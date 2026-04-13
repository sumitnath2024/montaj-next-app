"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '../../firebase/config';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import Image from 'next/image';

export default function BlogGallerySection() {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const fetchMagazineBlogs = async () => {
            try {
                const blogsQuery = query(
                    collection(db, 'blog_posts'),
                    orderBy('publishingDate', 'desc'),
                    limit(5)
                );
                
                const snapshot = await getDocs(blogsQuery);
                const fetchedPosts = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));
                
                setPosts(fetchedPosts);
            } catch (error) {
                console.error("Error fetching blogs for gallery: ", error);
            } finally {
                setLoading(false);
            }
        };

        fetchMagazineBlogs();
    }, []);

    const handlePostClick = (id) => {
        router.push(`/blogs/${id}`);
    };

    // ✨ FIX: Changed to English ('en-US') format
    const formatDate = (timestamp) => {
        if (!timestamp || !timestamp.seconds) return '';
        const date = new Date(timestamp.seconds * 1000);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    if (loading) {
        return <div className="py-20 text-center text-stone-500">ব্লগ লোড হচ্ছে...</div>;
    }

    if (posts.length === 0) return null;

    const featuredPost = posts[0];
    const sidePosts = posts.slice(1, 5);

    return (
        <div 
            className="w-full max-w-7xl mx-auto py-16 px-4 select-none"
            onContextMenu={(e) => e.preventDefault()} 
            onCopy={(e) => e.preventDefault()}
        >
            {/* Section Header */}
            <div className="flex justify-between items-end mb-8 border-b-2 border-gray-200 pb-4">
                <div>
                    <h2 className="text-3xl font-extrabold text-stone-800">
                        সাম্প্রতিক লেখা
                    </h2>
                    <p className="text-stone-500 mt-2">আমাদের ব্লগ ও প্রবন্ধগুলো পড়ে দেখুন</p>
                </div>
                <button 
                    onClick={() => router.push('/blogs')}
                    className="hidden sm:inline-block px-5 py-2 bg-orange-50 text-orange-600 font-semibold rounded-lg hover:bg-orange-100 transition-colors"
                >
                    সকল ব্লগ দেখুন <i className="fas fa-arrow-right ml-1"></i>
                </button>
            </div>

            {/* Magazine Grid Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* LEFT: Highlighted Featured Post */}
                {featuredPost && (
                    <div 
                        onClick={() => handlePostClick(featuredPost.id)}
                        className="group cursor-pointer flex flex-col h-full bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow border border-gray-50 p-4"
                    >
                        <div className="relative w-full h-[300px] sm:h-[400px] rounded-2xl overflow-hidden mb-5">
                            <Image 
                                src={featuredPost.featuredImageUrl || 'https://placehold.co/800x600?text=No+Image'} 
                                alt={featuredPost.title || 'Featured Blog'}
                                fill
                                className="object-cover transform transition-transform duration-500 group-hover:scale-105"
                            />
                        </div>
                        
                        {/* Author info above title */}
                        {featuredPost.authorName && (
                            <div className="text-sm font-medium text-gray-500 mb-2">
                                <i className="far fa-user mr-1"></i> {featuredPost.authorName}
                            </div>
                        )}
                        
                        <h3 className="text-2xl font-bold text-gray-900 group-hover:text-orange-600 transition-colors mb-3 line-clamp-2">
                            {featuredPost.title || 'শিরোনামহীন পোস্ট'}
                        </h3>
                        <p className="text-gray-600 line-clamp-3 mb-4 flex-grow">
                            {featuredPost.excerpt}
                        </p>
                        
                        {/* ✨ FIX: Added the bottom bar with Date (English) and View Count */}
                        <div className="flex-shrink-0 text-xs text-gray-500 flex justify-between items-center pt-3 mt-auto border-t border-gray-100">
                            <span className="flex items-center" title="Date">
                                <i className="fas fa-calendar-alt mr-1"></i> {formatDate(featuredPost.publishingDate)}
                            </span>
                            
                            {(featuredPost.viewCount > 0 || featuredPost.viewCount === 0) && (
                                <span className="flex items-center" title="Views">
                                    <i className="fas fa-eye mr-1"></i> {featuredPost.viewCount || 0}
                                </span>
                            )}
                        </div>
                    </div>
                )}

                {/* RIGHT: 4 Small Posts Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {sidePosts.map(post => (
                        <div 
                            key={post.id}
                            onClick={() => handlePostClick(post.id)}
                            className="group cursor-pointer flex flex-col bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow border border-gray-50 p-4"
                        >
                            <div className="relative w-full h-40 rounded-lg overflow-hidden mb-3">
                                <Image 
                                    src={post.featuredImageUrl || 'https://placehold.co/400x300?text=No+Image'} 
                                    alt={post.title || 'Blog'}
                                    fill
                                    className="object-cover transform transition-transform duration-500 group-hover:scale-110"
                                />
                            </div>
                            
                            <h4 className="font-bold text-gray-800 text-sm md:text-base group-hover:text-orange-600 transition-colors line-clamp-2 mb-1">
                                {post.title || 'শিরোনামহীন পোস্ট'}
                            </h4>
                            <p className="text-xs text-gray-500 line-clamp-1 mb-2">
                                {post.authorName || 'অজ্ঞাত লেখক'}
                            </p>
                            
                            <div className="flex-grow min-h-[0.5rem]" /> 
                            
                            {/* ✨ FIX: Added the bottom bar with Date (English) and View Count for small cards too */}
                            <div className="flex-shrink-0 text-[10px] sm:text-xs text-gray-500 flex justify-between items-center pt-2 border-t border-gray-100">
                                <span className="flex items-center" title="Date">
                                    <i className="fas fa-calendar-alt mr-1"></i> {formatDate(post.publishingDate)}
                                </span>
                                
                                {(post.viewCount > 0 || post.viewCount === 0) && (
                                    <span className="flex items-center" title="Views">
                                        <i className="fas fa-eye mr-1"></i> {post.viewCount || 0}
                                    </span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

            </div>
            
            {/* Mobile Button */}
            <div className="mt-8 text-center sm:hidden">
                <button 
                    onClick={() => router.push('/blogs')}
                    className="w-full px-5 py-3 bg-orange-50 text-orange-600 font-semibold rounded-lg hover:bg-orange-100 transition-colors"
                >
                    সকল ব্লগ দেখুন <i className="fas fa-arrow-right ml-1"></i>
                </button>
            </div>
        </div>
    );
}