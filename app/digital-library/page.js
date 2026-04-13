// app/digital-library/page.js
"use client";

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { db } from '../../firebase/config';
import { useAuth } from '../context/AuthContext';
import ImageSlideshow from '../components/ImageSlideshow';
import IconMenu from '../components/layout/IconMenu';
import SearchBar from '../components/SearchBar';
import DigitalLibraryFilterDrawer from '../components/DigitalLibraryFilterDrawer';
import ActiveFilters from '../components/ActiveFilters';
import Image from 'next/image';
import ScrollingText from '../components/ScrollingText';
import DigitalLibraryFeaturedSlideshow from '../components/DigitalLibraryFeaturedSlideshow';
// 🎯 IMPORT NAVBAR TO PASS PROPS (Assuming it's not in a separate layout)
import Navbar from '../components/layout/Navbar'; 


// --- ✨ Reusable E-Book Card Component (Unchanged) ---
const EbookCard = ({ book, onClick, entitlements }) => {
    // ... (EbookCard component code is unchanged) ...
    const [isNavigating, setIsNavigating] = useState(false); 
    const displayRating = book.rating || 0;
    
    // --- MODIFIED Badge Logic ---
    const { isSubscribed, purchasedIds, isLoading } = entitlements;
    let badgeHtml = null;

    // অগ্রাধিকার ১: ব্যবহারকারীর নিজস্ব স্ট্যাটাস চেক করুন
    if (!isLoading) { 
        const hasPurchased = purchasedIds.has(book.id);
        if (hasPurchased) {
            badgeHtml = <span className="text-xs font-bold text-white bg-green-600 px-2 py-1 rounded mb-2 inline-block">কেনা হয়েছে</span>;
        } else {
            const hasSubscriptionAccess = isSubscribed && (book.accessModel === 'subscription' || book.accessModel === 'both');
            if (hasSubscriptionAccess) {
                badgeHtml = <span className="text-xs font-bold text-white bg-purple-600 px-2 py-1 rounded mb-2 inline-block">সদস্যতা</span>;
            }
        }
    }

    // অগ্রাধিকার ২: যদি ব্যবহারকারীর কোনো বিশেষ ট্যাগ না থাকে, তবেই পাবলিক ট্যাগ দেখান
    if (badgeHtml === null) {
        if (book.accessModel === 'subscription') {
            badgeHtml = <span className="text-xs font-bold text-white bg-blue-600 px-2 py-1 rounded mb-2 inline-block">সদস্যদের জন্য</span>;
        } else if (book.accessModel === 'payment') {
            badgeHtml = <span className="text-xs font-bold text-white bg-purple-600 px-2 py-1 rounded mb-2 inline-block">ক্রয় করুন</span>;
        }
    }
    // --- END: Badge Logic ---

    // --- Price Calculation Logic (Unchanged) ---
    const showPrice = book.accessModel === 'payment' || book.accessModel === 'both';
    let finalPrice = 0;
    if (showPrice && book.sellPrice) {
        finalPrice = Math.round(book.sellPrice - (book.sellPrice * (book.discount || 0) / 100));
    }

    return (
        <div
            className="relative bg-white rounded-lg shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer flex flex-col"
            onClick={() => {
                setIsNavigating(true); 
                onClick(book);
            }}
        >
            {isNavigating && (
                <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center rounded-lg z-20">
                    <div className="w-10 h-10 border-4 border-dashed rounded-full animate-spin border-orange-500"></div>
                </div>
            )}
            <div className="relative">
                <img 
                  src={book.coverUrl || 'https://placehold.co/300x400?text=No+Cover'} 
                  alt={book.name || 'Book Cover'}
                  className="w-full h-auto object-cover" 
                />
            </div>
            <div className="p-4 flex flex-col flex-grow">
                
                {badgeHtml} 

                <h3 className="font-bold text-md text-gray-800 truncate" title={book.name || 'Untitled Book'}>
                    {book.name || 'Untitled Book'}
                </h3>
                <p className="text-sm text-gray-600 mb-2 truncate" title={book.author || ' '}>
                    {book.author || ' '}
                </p>

                {/* --- Price Display (Unchanged) --- */}
                {showPrice && (
                    <div className="mb-2">
                        {book.discount > 0 ? (
                            <div>
                                <span className="text-lg font-bold text-green-600">
                                    ₹{finalPrice}
                                </span>
                                <span className="text-sm line-through text-gray-500 ml-2">
                                    ₹{book.sellPrice}
                                </span>
                            </div>
                        ) : (
                            <span className="text-lg font-bold text-green-600">
                                ₹{book.sellPrice || 0}
                            </span>
                        )}
                    </div>
                )}

                <div className="mt-auto text-xs text-gray-500 flex justify-between items-center">
                    <span className="flex items-center" title="Views">
                        <i className="fas fa-eye mr-1"></i> {book.viewCount || 0}
                    </span>
                    <span className="flex items-center" title="Likes">
                        <i className="fas fa-thumbs-up mr-1"></i> {book.likeCount || 0}
                    </span>
                    {displayRating > 0 && (
                        <span className="flex items-center text-yellow-500 font-bold" title="Rating">
                            <i className="fas fa-star mr-1"></i> {displayRating}
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
};


export default function DigitalLibraryPage() {
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();
    const [allBooks, setAllBooks] = useState([]);
    const [filteredBooks, setFilteredBooks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
  
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [filterOptions, setFilterOptions] = useState({ category: [], author: [] });
    const [selectedFilters, setSelectedFilters] = useState({ category: null, author: null });
    
    const [isLinkNavigating, setIsLinkNavigating] = useState(false);
    const [scrollingText, setScrollingText] = useState('');
  
    const [currentPage, setCurrentPage] = useState(0);
    const booksPerPage = 15; 
    const searchResultsRef = useRef(null);

    // 🎯 CHANGE 1: ADD STATE FOR SEARCH/FILTER VISIBILITY
    const [isSearchVisible, setIsSearchVisible] = useState(false);
    // 👆 END CHANGE 1

    const heroImages = ["/img/hero1.jpg", "/img/hero2.jpg", "/img/hero3.jpg"];
  
    const isFiltering =
      searchQuery.length > 0 || Object.values(selectedFilters).some(value => value !== null);

    const [entitlements, setEntitlements] = useState({
        isSubscribed: false,
        purchasedIds: new Set(),
        isLoading: true,
    });
    
    const [featuredBooks, setFeaturedBooks] = useState([]);

    // --- Data Fetching (Unchanged) ---
    useEffect(() => {
        // ... (fetchInitialData logic is unchanged) ...
        const fetchInitialData = async () => {
            setLoading(true);
            try {
                const booksPromise = db.collection('epub_library').get();
                const categoryDocPromise = db.collection("categories").where("name", "==", "Books").limit(1).get();
                const scrollingTextPromise = db.collection("site_content").doc("scrolling_text").get();
                
                const [booksSnapshot, categoryDocSnapshot, scrollingTextDoc] = await Promise.all([
                    booksPromise, 
                    categoryDocPromise,
                    scrollingTextPromise
                ]);
                
                if (scrollingTextDoc.exists) {
                    setScrollingText(scrollingTextDoc.data().message);
                }

                const books = booksSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

                const subcategoriesMap = new Map();
                if (!categoryDocSnapshot.empty) {
                    const booksCatId = categoryDocSnapshot.docs[0].id;
                    const subcategoriesSnapshot = await db.collection("categories").doc(booksCatId).collection("subcategories").get();
                    subcategoriesSnapshot.forEach(doc => {
                        subcategoriesMap.set(doc.id, doc.data().name);
                    });
                }
                
                const booksWithCategoryNames = books.map(book => ({
                    ...book,
                    subcategoryName: subcategoriesMap.get(book.subcategory) || null
                }));

                // --- Logic for Featured Books (Unchanged) ---
                // Sort by createdAt timestamp (newest first), fallback to viewCount
                const sortedForFeatured = [...booksWithCategoryNames].sort((a, b) => {
                    const dateB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
                    const dateA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
                    
                    if (dateB !== dateA) {
                        return dateB - dateA;
                    }
                    
                    return (b.viewCount || 0) - (a.viewCount || 0);
                });
                setFeaturedBooks(sortedForFeatured.slice(0, 5)); // Get top 5
                // --- END: Featured Books Logic ---


                // Original sort for 'allBooks' (by name)
                booksWithCategoryNames.sort((a, b) => {
                    const nameA = a.name || '';
                    const nameB = b.name || '';
                    return nameA.localeCompare(nameB, 'bn');
                });
                
                setAllBooks(booksWithCategoryNames);
      
                const authors = [...new Set(booksWithCategoryNames.map(b => b.author).filter(Boolean))];
                const usedSubcategoryIds = new Set(booksWithCategoryNames.map(b => b.subcategory).filter(Boolean));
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
              console.error("Error fetching digital library data: ", error);
            } finally {
              setLoading(false);
            }
          };
          fetchInitialData();
    }, []);
  
    // --- useEffect to fetch user entitlements (Unchanged) ---
    useEffect(() => {
        // ... (fetchEntitlements logic is unchanged) ...
        if (authLoading) {
            return; // Wait for auth to be ready
        }

        if (!user) {
            // User is not logged in, entitlements are known (none)
            setEntitlements({ isSubscribed: false, purchasedIds: new Set(), isLoading: false });
            return;
        }

        // User is logged in, fetch their data
        const fetchEntitlements = async () => {
            try {
                // 1. Check subscription (using 30-day logic)
                let userIsSubscribed = false;
                if (user.lastSubscribedAt) {
                    const startDate = user.lastSubscribedAt.toDate();
                    const expiryDate = new Date(startDate.getTime());
                    expiryDate.setDate(startDate.getDate() + 30);
                    if (new Date() < expiryDate) {
                        userIsSubscribed = true;
                    }
                }

                // 2. Fetch purchased book IDs
                const purchaseSnap = await db.collection('users').doc(user.uid).collection('purchasedEbooks').get();
                const userPurchasedIds = new Set(purchaseSnap.docs.map(doc => doc.id));

                setEntitlements({
                    isSubscribed: userIsSubscribed,
                    purchasedIds: userPurchasedIds,
                    isLoading: false,
                });

            } catch (error) {
                console.error("Error fetching user entitlements:", error);
                setEntitlements({ isSubscribed: false, purchasedIds: new Set(), isLoading: false });
            }
        };

        fetchEntitlements();
    }, [user, authLoading, user?.lastSubscribedAt]);
    
    // --- Filter useEffect (Modified to check isSearchVisible for scroll) ---
    useEffect(() => {
        if (!isFiltering) {
            setFilteredBooks([]);
            return;
        }

        let booksToFilter = [...allBooks];
        
        if (searchQuery) {
          const lowercasedQuery = searchQuery.toLowerCase();
          booksToFilter = booksToFilter.filter(book =>
            book.name?.toLowerCase().includes(lowercasedQuery) ||
            book.author?.toLowerCase().includes(lowercasedQuery)||
			book.ename?.toLowerCase().includes(lowercasedQuery) ||
			book.eauthor?.toLowerCase().includes(lowercasedQuery)
          );
        }

        Object.keys(selectedFilters).forEach(key => {
          const value = selectedFilters[key];
          if (value) {
            if (key === 'category') {
                booksToFilter = booksToFilter.filter(book => book.subcategory === value);
            } else {
                booksToFilter = booksToFilter.filter(book => book[key]?.trim() === value.trim());
            }
          }
        });

        setFilteredBooks(booksToFilter);

        // 🎯 CHANGE 2: Only scroll if search is visible
        if (searchResultsRef.current && isSearchVisible) {
            searchResultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        
    }, [searchQuery, selectedFilters, allBooks, isFiltering, isSearchVisible]); // Added isSearchVisible dependency
  
    // --- Handler Functions (Modified clearAllFilters) ---
    const handleFilterChange = (key, value) => { setSelectedFilters(prev => ({ ...prev, [key]: value })); };
    const clearAllFilters = () => { 
        setSelectedFilters({ category: null, author: null }); 
        setSearchQuery('');
        setIsDrawerOpen(false); 
        // 🎯 CHANGE 3: Hide search bar when clearing all filters
        setIsSearchVisible(false);
    };
    const handleBookClick = (book) => { router.push(`/digital-library/${book.id}`); };

    // 🎯 CHANGE 4: Define the toggle function
    const toggleSearchVisibility = () => {
        setIsSearchVisible(prev => !prev);
        // Also ensure the drawer is closed when toggling the search bar off
        if (isSearchVisible) {
            setIsDrawerOpen(false);
        }
    };
    // 👆 END CHANGE 4

    // --- Pagination logic (Unchanged) ---
    const totalPages = Math.ceil(allBooks.length / booksPerPage);
    const startIndex = currentPage * booksPerPage;
    const currentBooksOnPage = allBooks.slice(startIndex, startIndex + booksPerPage);

    const handleNextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages - 1));
    const handlePrevPage = () => setCurrentPage(prev => Math.max(prev - 1, 0));

    const PaginationControls = () => (
      <div className="flex justify-between items-center mt-4 mb-8">
        <button
          onClick={handlePrevPage}
          disabled={currentPage === 0}
          className="flex items-center gap-2 px-5 py-2 bg-orange-500 text-white font-bold rounded-lg shadow-md hover:bg-orange-600 hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200 disabled:bg-stone-400 disabled:shadow-md disabled:transform-none disabled:cursor-not-allowed"
        >
          <i className="fas fa-arrow-left"></i>
          <span>পূর্ববর্তী</span>
        </button>
        <span className="text-lg text-stone-700 font-bold">
          Page {currentPage + 1} of {totalPages}
        </span>
        <button
          onClick={handleNextPage}
          disabled={currentPage >= totalPages - 1}
          className="flex items-center gap-2 px-5 py-2 bg-orange-500 text-white font-bold rounded-lg shadow-md hover:bg-orange-600 hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200 disabled:bg-stone-400 disabled:shadow-md disabled:transform-none disabled:cursor-not-allowed"
        >
          <span>পরবর্তী</span>
          <i className="fas fa-arrow-right"></i>
        </button>
      </div>
    );


    return (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-2 py-1">
           
            <Navbar 
                onSearchToggle={toggleSearchVisibility}  
                isSearchEnabled={true} 
                isSearchVisible={isSearchVisible}
                searchComponent={
                    <SearchBar 
                        searchQuery={searchQuery} 
                        setSearchQuery={setSearchQuery} 
                        placeholder="বই বা লেখকের নাম দিয়ে খুঁজুন..."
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
            
            {/* H1 for the main page title */}
            <h1 className="sr-only">Digital Library</h1> 
            
            {/* 🎯 CHANGE 6: CONDITIONAL RENDERING OF SEARCH/FILTER UI */}
            {isSearchVisible && (
                <div className="flex items-center gap-1 my-1">
                    <div className="flex-grow">
                        <SearchBar searchQuery={searchQuery} setSearchQuery={setSearchQuery} />
                    </div>
                    <button 
                        onClick={() => setIsDrawerOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-white border border-stone-300 rounded-lg shadow-sm hover:bg-stone-50 transition-all"
                    >
                        <i className="fas fa-filter text-orange-500"></i>
                        <span className="font-semibold text-stone-700">Filters</span>
                    </button>
                </div>
            )}
            
            {/* Only show active filters if the search bar is visible OR if filtering is active (for continuity) */}
            {(isSearchVisible || isFiltering) && (
                <ActiveFilters 
                    selectedFilters={selectedFilters} 
                    onRemove={handleFilterChange}
                    categoryOptions={filterOptions.category} 
                />
            )}
            {/* 🎯 END CHANGE 6 */}

            {/* --- Search Results Block (H2) --- */}
            {isFiltering && (
                <div ref={searchResultsRef} className="my-12">
                    <h2 className="text-2xl font-bold text-stone-800 mb-6 border-b-2 border-orange-500 pb-2">
                        Search Results ({filteredBooks.length})
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-6 gap-y-10">
                        {filteredBooks.length > 0 ? (
                            filteredBooks.map(book => 
                                <EbookCard 
                                    key={book.id} 
                                    book={book} 
                                    onClick={handleBookClick} 
                                    entitlements={entitlements} 
                                />
                            )
                        ) : (
                            <p className="col-span-full text-center text-stone-500 py-10">
                                অনুসন্ধানের সাথে মেলে এমন কোনো বই খুঁজে পাওয়া যায়নি।
                            </p> 
                        )}
                    </div>
                </div>
            )}


            <IconMenu /> 
            <ImageSlideshow images={heroImages} />

			
            {/* Assuming DigitalLibraryFeaturedSlideshow contains its own H3 or div/p and does not need a page-level heading */}
            {featuredBooks.length > 0 && !loading && (
                <DigitalLibraryFeaturedSlideshow books={featuredBooks} />
            )}
            
            {/* --- Main Grid (H2) --- */}
            <div className="my-12">
                {loading ? (
                    <p className="text-center text-stone-500 py-10">লাইব্রেরি লোড হচ্ছে...</p>
                ) : (
                    <>
                        <h2 className="text-2xl font-bold text-stone-800 mb-6 border-b-2 border-orange-500 pb-2">
                            সকল বই
                        </h2>
                    
                        {totalPages > 1 && <PaginationControls />}

                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-6 gap-y-10">
                            {currentBooksOnPage.length > 0 ? (
                                currentBooksOnPage.map(book => 
                                    <EbookCard 
                                        key={book.id} 
                                        book={book} 
                                        onClick={handleBookClick} 
                                        entitlements={entitlements} 
                                    />
                                )
                            ) : (
                                <p className="col-span-full text-center text-stone-500 py-10">
                                    লাইব্রেরিতে কোনো বই খুঁজে পাওয়া যায়নি।
                                </p>
                            )}
                        </div>

                        {totalPages > 1 && <PaginationControls />}
                    </>
                )}
            </div>

            {/* --- Filter Drawer (Unchanged) --- */}
            <DigitalLibraryFilterDrawer 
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