// app/blogs/page.js
"use client";

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
// ** ADDED FIREBASE IMPORTS FOR BOOKMARK QUERIES **
import { db } from '../../firebase/config';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore'; 

import { useAuth } from '../context/AuthContext';
import ImageSlideshow from '../components/ImageSlideshow';
import IconMenu from '../components/layout/IconMenu';
import SearchBar from '../components/SearchBar';
import ActiveFilters from '../components/ActiveFilters';
import Image from 'next/image';
import ScrollingText from '../components/ScrollingText';

import BlogFilterDrawer from '../components/BlogFilterDrawer'; 
import BlogFeaturedSlideshow from '../components/BlogFeaturedSlideshow';

// 🎯 New: Import Navbar to pass the toggle function (assuming your setup)
import Navbar from '../components/layout/Navbar'; 

// ** CONSTANT FOR BOOKMARK COLLECTION NAME **
const BOOKMARKS_COLLECTION = "user_bookmarks";

// --- ✨ Reusable Blog Card Component (Kept as is for compatibility) ---
const BlogCard = ({ post, onClick, entitlements }) => {
    const [isNavigating, setIsNavigating] = useState(false); 
    
    const { isSubscribed, isLoading } = entitlements;
    let badgeHtml = null;

    // Badge Logic
    if (!isLoading) {
        const hasSubscriptionAccess = isSubscribed && (post.accessModel === 'subscription');
        if (hasSubscriptionAccess) {
            badgeHtml = <span className="text-xs font-bold text-white bg-purple-600 px-2 py-1 rounded mb-2 inline-block">Subscribed</span>;
        }
    }
   if (badgeHtml === null) {
        if (post.accessModel === 'subscription') {
            badgeHtml = <span className="text-xs font-bold text-white bg-blue-600 px-2 py-1 rounded mb-2 inline-block">Subscription</span>;
        } 
    }

    // Format date
    const formattedDate = post.createdAt?.seconds
      ? new Date(post.createdAt.seconds * 1000).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })
      : '';

    // --- Start of BlogCard return statement ---
    return (
        <div
            className="relative bg-white rounded-lg shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer flex flex-col h-full"
            onClick={() => {
                setIsNavigating(true); 
                onClick(post);
            }}
        >
            {isNavigating && (
                <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center rounded-lg z-20">
                    <div className="w-10 h-10 border-4 border-dashed rounded-full animate-spin border-orange-500"></div>
                </div>
            )}
            
            <Image 
              src={post.featuredImageUrl || 'https://placehold.co/500x300?text=No+Image'} 
              alt={post.title || 'Blog Post'}
              width={500}
              height={300} 
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="w-full h-auto object-cover rounded-t-lg bg-gray-100"
            />
            
            {/* Content area: Must use flex-col flex-grow */}
            <div className="p-4 flex flex-col flex-grow">
                
                {/* --- Content that always starts at the top --- */}
                <div className="flex-shrink-0">
                    {badgeHtml} 
                    <h3 className="font-bold text-md text-gray-800 line-clamp-2" title={post.title || 'Untitled Post'}>
                        {post.title || 'Untitled Post'}
                    </h3>
                    <p className="text-sm text-gray-600 mb-2 truncate" title={post.authorName || ' '}>
                        {post.authorName || ' '}
                    </p>
                    <p className="text-sm text-gray-500 line-clamp-3 mb-2">
                        {post.excerpt}
                    </p>
                </div>
                
                {/* --- FIX: Spacer element forces bottom content down --- */}
                <div className="flex-grow min-h-[0.5rem]" /> 
                
                {/* --- Bottom Aligned Metadata & Stats (Always at the bottom) --- */}
                <div className="flex-shrink-0 text-xs text-gray-500 flex justify-between items-center pt-2 border-t border-gray-100">
                    <span className="flex items-center" title="Date">
                        <i className="fas fa-calendar-alt mr-1"></i> {formattedDate}
                    </span>
                    
                    <div className="flex items-center gap-3">
                        {post.viewCount > 0 && (
                            <span className="flex items-center" title="Views">
                                <i className="fas fa-eye mr-1"></i> {post.viewCount}
                            </span>
                        )}
                        {post.likeCount > 0 && (
                            <span className="flex items-center" title="Likes">
                                <i className="fas fa-heart mr-1"></i> {post.likeCount}
                            </span>
                        )}
                        {post.rating > 0 && (
                            <span className="flex items-center text-orange-500" title="Rating">
                                <i className="fas fa-star mr-1"></i> {post.rating.toFixed(1)}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
// --- End of BlogCard Component ---


export default function PublicBlogsPage() {
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();
    const [allPosts, setAllPosts] = useState([]);
    const [filteredPosts, setFilteredPosts] = useState([]);
    const [featuredPosts, setFeaturedPosts] = useState([]);
    const [latestPosts, setLatestPosts] = useState([]);
    const [bookmarkedPosts, setBookmarkedPosts] = useState([]);
    const [isBookmarkSectionLoading, setIsBookmarkSectionLoading] = useState(true);

    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
  
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [filterOptions, setFilterOptions] = useState({ category: [], author: [] });
    const [selectedFilters, setSelectedFilters] = useState({ category: null, author: null });
    
    const [scrollingText, setScrollingText] = useState('');
  
    const [currentPage, setCurrentPage] = useState(0);
    const postsPerPage = 12; 
    const searchResultsRef = useRef(null);

    const [isSearchVisible, setIsSearchVisible] = useState(false);

    const heroImages = ["/img/hero1.jpg", "/img/hero2.jpg", "/img/hero3.jpg"];
  
    const isFiltering =
      searchQuery.length > 0 || Object.values(selectedFilters).some(value => value !== null);

    const [entitlements, setEntitlements] = useState({
        isSubscribed: false,
        isLoading: true,
    });
    
    // --- ORIGINAL useEffects (UNCHANGED) ---
    useEffect(() => {
        const fetchInitialData = async () => {
            setLoading(true);
            try {
                // Simplified post fetching to get all for local filtering
                const postsPromise = db.collection('blog_posts').orderBy('publishingDate', 'desc').get();
                const categoryDocPromise = db.collection("categories").where("name", "==", "Blog").limit(1).get();
                const scrollingTextPromise = db.collection("site_content").doc("scrolling_text").get();
                
                const [postsSnapshot, categoryDocSnapshot, scrollingTextDoc] = await Promise.all([
                    postsPromise, 
                    categoryDocPromise,
                    scrollingTextPromise
                ]);
                
                if (scrollingTextDoc.exists) {
                    setScrollingText(scrollingTextDoc.data().message);
                }

                const posts = postsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

                const subcategoriesMap = new Map();
                if (!categoryDocSnapshot.empty) {
                    const blogCatId = categoryDocSnapshot.docs[0].id;
                    const subcategoriesSnapshot = await db.collection("categories").doc(blogCatId).collection("subcategories").get();
                    subcategoriesSnapshot.forEach(doc => {
                        subcategoriesMap.set(doc.id, doc.data().name);
                    });
                }
                
                const postsWithCategoryNames = posts.map(post => ({
                    ...post,
                    categoryName: subcategoriesMap.get(post.category) || null
                }));

                // Set all post data
                setAllPosts(postsWithCategoryNames);

                // Featured, Latest, and Filters setup remain the same...
                setFeaturedPosts(postsWithCategoryNames.filter(p => p.isFeatured === true).slice(0, 5));
      
                const now = new Date();
                const currentYear = now.getFullYear();
                const currentMonth = now.getMonth(); 

                const latestOfTheMonth = postsWithCategoryNames.filter(post => {
                    if (!post.publishingDate?.seconds) return false;
                    const postDate = new Date(post.publishingDate.seconds * 1000);
                    return postDate.getFullYear() === currentYear && postDate.getMonth() === currentMonth;
                });
                
                setLatestPosts(latestOfTheMonth.slice(0, 10));

                const authors = [...new Set(postsWithCategoryNames.map(b => b.authorName).filter(Boolean))];
                const usedSubcategoryIds = new Set(postsWithCategoryNames.map(b => b.category).filter(Boolean));
                const relevantCategories = [];
                usedSubcategoryIds.forEach(id => {
                    if (subcategoriesMap.has(id)) {
                        relevantCategories.push({ id: id, name: subcategoriesMap.get(id) });
                    }
                });
              
                setFilterOptions({
                    author: authors.sort(),
                    category: relevantCategories.sort((a, b) => a.name.localeCompare(b.name, 'bn')),
                });
      
            } catch (error) {
              console.error("Error fetching blog data: ", error);
            } finally {
              setLoading(false);
            }
          };
          fetchInitialData();
    }, []);
    
    // ** NEW useEffect to fetch Bookmarked Posts (Unchanged) **
    useEffect(() => {
        const fetchBookmarkedPosts = async () => {
            if (authLoading || !user) {
                setBookmarkedPosts([]);
                setIsBookmarkSectionLoading(false);
                return;
            }

            setIsBookmarkSectionLoading(true);
            try {
                // 1. Get all bookmark documents for the current user
                const bookmarkQuery = query(
                    collection(db, BOOKMARKS_COLLECTION),
                    where("userId", "==", user.uid)
                );
                const bookmarkSnapshot = await getDocs(bookmarkQuery);

                if (bookmarkSnapshot.empty) {
                    setBookmarkedPosts([]);
                    return;
                }

                // 2. Extract post IDs
                const bookmarkedPostIds = bookmarkSnapshot.docs.map(doc => doc.data().postId).filter(Boolean);

                // 3. Fetch the actual blog posts corresponding to those IDs
                if (allPosts.length > 0) {
                    // Use local state if already loaded
                    const posts = allPosts.filter(post => bookmarkedPostIds.includes(post.id));
                    setBookmarkedPosts(posts);
                } else {
                    // Fallback: Fetch posts individually (less efficient but reliable)
                    const postPromises = bookmarkedPostIds.map(postId => 
                        getDoc(doc(db, 'blog_posts', postId))
                    );
                    const postSnapshots = await Promise.all(postPromises);
                    
                    const posts = postSnapshots
                        .filter(snap => snap.exists())
                        .map(snap => ({ id: snap.id, ...snap.data() }));
                        
                    setBookmarkedPosts(posts);
                }

            } catch (error) {
                console.error("Error fetching bookmarked posts: ", error);
                setBookmarkedPosts([]);
            } finally {
                setIsBookmarkSectionLoading(false);
            }
        };

        fetchBookmarkedPosts();
    }, [user, authLoading, allPosts]); 


    // Subscription logic remains the same
    useEffect(() => {
        if (authLoading) {
            return;
        }

        if (!user) {
            setEntitlements({ isSubscribed: false, isLoading: false });
            return;
        }

        const checkSubscription = () => {
            let userIsSubscribed = false;
            if (user.lastSubscribedAt) {
                const startDate = user.lastSubscribedAt.toDate();
                const expiryDate = new Date(startDate.getTime());
                expiryDate.setDate(startDate.getDate() + 30);
                if (new Date() < expiryDate) {
                    userIsSubscribed = true;
                }
            }
            setEntitlements({
                isSubscribed: userIsSubscribed,
                isLoading: false,
            });
        };

        checkSubscription();
    }, [user, authLoading, user?.lastSubscribedAt]);
    
    // Filtering logic remains the same
    useEffect(() => {
        if (!isFiltering) {
            setFilteredPosts([]);
            return;
        }

        let postsToFilter = [...allPosts];
        
        if (searchQuery) {
          const lowercasedQuery = searchQuery.toLowerCase();
          postsToFilter = postsToFilter.filter(post =>
            post.title?.toLowerCase().includes(lowercasedQuery) ||
            post.authorName?.toLowerCase().includes(lowercasedQuery) ||
            post.etitle?.toLowerCase().includes(lowercasedQuery) ||
            post.eauthorName?.toLowerCase().includes(lowercasedQuery)
          );
        }

        Object.keys(selectedFilters).forEach(key => {
          const value = selectedFilters[key];
          if (value) {
            if (key === 'category') {
                postsToFilter = postsToFilter.filter(post => post.category === value);
            } else if (key === 'author') {
                postsToFilter = postsToFilter.filter(post => post.authorName?.trim() === value.trim());
            }
          }
        });

        setFilteredPosts(postsToFilter);

        // 🎯 FIX: Only scroll if search is visible
        if (searchResultsRef.current && isSearchVisible) {
            searchResultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        
    }, [searchQuery, selectedFilters, allPosts, isFiltering, isSearchVisible]);
  
    const handleFilterChange = (key, value) => { setSelectedFilters(prev => ({ ...prev, [key]: value })); };
    
    // 🎯 MODIFY clearAllFilters to hide the search bar
    const clearAllFilters = () => { 
        setSelectedFilters({ category: null, author: null }); 
        setSearchQuery('');
        setIsDrawerOpen(false); 
        setIsSearchVisible(false); // Hide the search bar
    };

    const handlePostClick = (post) => { router.push(`/blogs/${post.id}`); };
    
    // 🎯 NEW: Define the toggle function
    const toggleSearchVisibility = () => {
        setIsSearchVisible(prev => !prev);
        // Also ensure the drawer is closed when toggling the search bar off
        if (isSearchVisible) {
            setIsDrawerOpen(false);
        }
    };

    const totalPages = Math.ceil(allPosts.length / postsPerPage);
    const startIndex = currentPage * postsPerPage;
    const currentPostsOnPage = allPosts.slice(startIndex, startIndex + postsPerPage);

    const handleNextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages - 1));
    const handlePrevPage = () => setCurrentPage(prev => Math.max(prev - 1, 0));

    const PaginationControls = () => (
        <div className="flex justify-between items-center mt-4 mb-8">
            <button
            onClick={handlePrevPage}
            disabled={currentPage === 0}
            className="flex items-center gap-2 px-5 py-2 bg-orange-500 text-white font-bold rounded-lg shadow-md hover:bg-orange-600 disabled:bg-stone-400"
            >
            <i className="fas fa-arrow-left"></i>
            <span>Previous</span>
            </button>
            <span className="text-lg text-stone-700 font-bold">
            Page {currentPage + 1} of {totalPages}
            </span>
            <button
            onClick={handleNextPage}
            disabled={currentPage >= totalPages - 1}
            className="flex items-center gap-2 px-5 py-2 bg-orange-500 text-white font-bold rounded-lg shadow-md hover:bg-orange-600 disabled:bg-stone-400"
            >
            <span>Next</span>
            <i className="fas fa-arrow-right"></i>
            </button>
        </div>
    );


    // -------------------------------------------------------------------
    // --- ✨ REDESIGNED RETURN STATEMENT (Modified for H1/H2 constraint) ---
    // -------------------------------------------------------------------
    return (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-2 py-1">
        
            {/* 1. Header & Navigation */}
            <Navbar 
            onSearchToggle={toggleSearchVisibility}  
            isSearchEnabled={true} 
            isSearchVisible={isSearchVisible}
            searchComponent={
                <SearchBar 
                    searchQuery={searchQuery} 
                    setSearchQuery={setSearchQuery} 
                    placeholder="Search blogs, authors..." 
                />
            }
            filterButton={
                <button 
                    onClick={() => setIsDrawerOpen(true)}
                    className="flex-shrink-0 flex items-center gap-2 px-4 py-2 bg-white border border-stone-300 rounded-lg shadow-sm hover:bg-stone-100 transition duration-150"
                >
                    <i className="fas fa-filter text-orange-500"></i>
                    <span className="hidden sm:inline font-semibold text-stone-700">Filters</span>
                </button>
            }
        />
            <ScrollingText text={scrollingText} />
            <IconMenu /> 

            {/* H1 - Main Page Title */}
            <h1 className="sr-only">Blogs & Articles</h1> 

            {/* 2. Collapsible Search/Filter UI - Prominent Placement */}
            <div className="my-6">
                {isSearchVisible && (
                    <div className="p-4 bg-gray-50 rounded-xl shadow-inner mb-4">
                        <div className="flex items-center gap-3">
                            <div className="flex-grow">
                                {/* Visually separate search functionality */}
                                <h2 className="sr-only">Search and Filters</h2> 
                                <SearchBar searchQuery={searchQuery} setSearchQuery={setSearchQuery} placeholder="Search blogs, authors..." />
                            </div>
                            <button 
                                onClick={() => setIsDrawerOpen(true)}
                                className="flex-shrink-0 flex items-center gap-2 px-4 py-2 bg-white border border-stone-300 rounded-lg shadow-sm hover:bg-stone-100 transition duration-150"
                                title="Open Filters"
                            >
                                <i className="fas fa-filter text-orange-500"></i>
                                <span className="hidden sm:inline font-semibold text-stone-700">Filters</span>
                            </button>
                        </div>
                        
                        {(isSearchVisible || isFiltering) && (
                            <div className="pt-3">
                                <ActiveFilters 
                                    selectedFilters={selectedFilters} 
                                    onRemove={handleFilterChange}
                                    categoryOptions={filterOptions.category} 
                                />
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* 3. Hero / Featured Content (Full Width) - Use featured or generic slideshow */}
            <div className="my-10">
                <h2 className="sr-only">Featured Blog Posts</h2>
                {featuredPosts.length > 0 && !loading ? (
                    <BlogFeaturedSlideshow posts={featuredPosts} />
                ) : (
                    <ImageSlideshow images={heroImages} />
                )}
            </div>
            
            {/* 4. MAIN LAYOUT: Two Columns (Main Content & Sidebar) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 mt-12">
                
                {/* 4a. MAIN CONTENT COLUMN (2/3 width) */}
                <div className="lg:col-span-2">

                    {/* Search Results (CONDITIONAL) - H2: Search Results */}
                    {isFiltering ? (
                        <div ref={searchResultsRef} className="mb-12">
                            <h2 className="text-3xl font-extrabold text-stone-800 mb-6 border-b-4 border-orange-500 pb-3">
                                Search Results ({filteredPosts.length})
                            </h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-10">
                                {filteredPosts.length > 0 ? (
                                    filteredPosts.map(post => 
                                        <BlogCard 
                                            key={post.id} 
                                            post={post} 
                                            onClick={handlePostClick} 
                                            entitlements={entitlements}
                                        />
                                    )
                                ) : (
                                    <p className="col-span-full text-center text-stone-500 py-10">
                                        No blog posts found matching your search. Try adjusting the query or filters.
                                    </p> 
                                )}
                            </div>
                        </div>
                    ) : (
                        /* All Blog Posts (MAIN GRID) - H2: All Posts */
                        <div className="my-12">
                            <h2 className="text-3xl font-extrabold text-stone-800 mb-6 border-b-4 border-orange-500 pb-3">
                                সকল ব্লগ পোস্ট
                            </h2>
                            
                            {loading ? (
                                <p className="text-center text-stone-500 py-10">Loading blog posts...</p>
                            ) : (
                                <>
                                    {totalPages > 1 && <PaginationControls />}

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-10">
                                        {currentPostsOnPage.length > 0 ? (
                                            currentPostsOnPage.map(post => 
                                                <BlogCard 
                                                    key={post.id} 
                                                    post={post} 
                                                    onClick={handlePostClick} 
                                                    entitlements={entitlements}
                                                />
                                            )
                                        ) : (
                                            <p className="col-span-full text-center text-stone-500 py-10">
                                                No blog posts found.
                                            </p>
                                        )}
                                    </div>

                                    {totalPages > 1 && <PaginationControls />}
                                </>
                            )}
                        </div>
                    )}
                </div>

                {/* 4b. SIDEBAR COLUMN (1/3 width) */}
                <aside className="lg:col-span-1 space-y-10 pt-4">
                    {/* H2: Sidebar Content */}
                    <h2 className="sr-only">Additional Blogs and Bookmarks</h2>

                    {/* Latest This Month (Now using H3) */}
                    {latestPosts.length > 0 && !loading && (
                        <div>
                            <h3 className="text-xl font-bold text-stone-800 mb-4 pb-2 border-b border-orange-500">
                                <i className="fas fa-fire mr-2 text-red-500"></i> নতুন সংযোজন
                            </h3>
                            {/* NOTE: If BlogFeaturedSlideshow looks bulky here, you might want to create a lighter 'BlogList' component */}
                            <BlogFeaturedSlideshow posts={latestPosts} />
                        </div>
                    )}

                    {/* Bookmarked Posts Section (Now using H3) */}
                    {user && (
                        <div>
                            <h3 className="text-xl font-bold text-stone-800 mb-4 pb-2 border-b border-orange-500">
                                <i className="fas fa-bookmark mr-2 text-yellow-500"></i>আমার সেভ করা পোস্টসমূহ
                            </h3>
                            
                            {isBookmarkSectionLoading ? (
                                 <p className="text-center text-stone-500 py-6">বুকমার্ক লোড হচ্ছে...</p>
                            ) : bookmarkedPosts.length > 0 ? (
                                <div className="grid grid-cols-1 gap-y-6"> {/* Simplified grid for sidebar */}
                                    {bookmarkedPosts.map(post => (
                                        <BlogCard 
                                            key={post.id} 
                                            post={post} 
                                            onClick={handlePostClick} 
                                            entitlements={entitlements}
                                        />
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center text-stone-500 py-6 border border-dashed border-stone-300 rounded-lg text-sm">
                                    <i className="far fa-bookmark mb-2"></i>
                                    <p>আপনার কোনো বুকমার্ক করা পোস্ট নেই।</p>
                                </div>
                            )}
                        </div>
                    )}
                    
                </aside>
                
            </div>
            
            {/* Filter Drawer (Remains at the end) */}
            <BlogFilterDrawer 
                isOpen={isDrawerOpen} 
                onClose={() => setIsDrawerOpen(false)}
                options={filterOptions}
                selected={selectedFilters}
                onChange={handleFilterChange}
                onClear={clearAllFilters}
            />
        </div>
    );
}