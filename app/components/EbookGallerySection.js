"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '../../firebase/config';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import Image from 'next/image';

export default function EbookGallerySection() {
    const [books, setBooks] = useState([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const fetchLatestEbooks = async () => {
            try {
                // Fetch the 5 most recently added e-books
                const booksQuery = query(
                    collection(db, 'epub_library'),
                    orderBy('createdAt', 'desc'),
                    limit(5)
                );
                
                const snapshot = await getDocs(booksQuery);
                const fetchedBooks = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));
                
                setBooks(fetchedBooks);
            } catch (error) {
                console.error("Error fetching ebooks for homepage: ", error);
            } finally {
                setLoading(false);
            }
        };

        fetchLatestEbooks();
    }, []);

    const handleBookClick = (id) => {
        router.push(`/digital-library/${id}`);
    };

    if (loading) {
        return <div className="py-20 text-center text-stone-500">বই লোড হচ্ছে...</div>;
    }

    if (books.length === 0) return null;

    return (
        <div className="w-full max-w-7xl mx-auto py-16 px-4">
            {/* Section Header */}
            <div className="flex justify-between items-end mb-8 border-b-2 border-gray-200 pb-4">
                <div>
                    <h2 className="text-3xl font-extrabold text-stone-800">
                        ই-বুক
                    </h2>
                    <p className="text-stone-500 mt-2">আমাদের সংগ্রহ থেকে আপনার পছন্দের ই-বুকটি বেছে নিন</p>
                </div>
                <button 
                    onClick={() => router.push('/digital-library')}
                    className="hidden sm:inline-block px-5 py-2 bg-purple-50 text-purple-700 font-semibold rounded-lg hover:bg-purple-100 transition-colors"
                >
                    আমাদের ই-লাইব্রেরি দেখুন  <i className="fas fa-arrow-right ml-1"></i>
                </button>
            </div>

            {/* E-book Responsive Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
                {books.map((book) => {
                    // Badge Logic (Simplified for Homepage Visitors)
                    let badgeHtml = null;
                    if (book.accessModel === 'subscription') {
                        badgeHtml = <span className="absolute top-2 left-2 z-10 text-[10px] font-bold text-white bg-blue-600 px-2 py-1 rounded shadow-sm">সদস্যদের জন্য</span>;
                    } else if (book.accessModel === 'payment' || book.accessModel === 'both') {
                        badgeHtml = <span className="absolute top-2 left-2 z-10 text-[10px] font-bold text-white bg-purple-600 px-2 py-1 rounded shadow-sm">ক্রয় করুন</span>;
                    }

                    // Price Calculation Logic
                    const showPrice = book.accessModel === 'payment' || book.accessModel === 'both';
                    let finalPrice = 0;
                    if (showPrice && book.sellPrice) {
                        finalPrice = Math.round(book.sellPrice - (book.sellPrice * (book.discount || 0) / 100));
                    }

                    return (
                        <div
                            key={book.id}
                            onClick={() => handleBookClick(book.id)}
                            className="group cursor-pointer flex flex-col bg-white rounded-lg shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 border border-gray-100 overflow-hidden"
                        >
                            {/* Book Cover */}
                            <div className="relative w-full aspect-[3/4] bg-gray-100">
                                {badgeHtml}
                                <Image 
                                    src={book.coverUrl || 'https://placehold.co/300x400?text=No+Cover'} 
                                    alt={book.name || 'Book Cover'}
                                    fill
                                    className="object-cover"
                                    sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 20vw"
                                />
                            </div>

                            {/* Book Details */}
                            <div className="p-4 flex flex-col flex-grow">
                                <h3 className="font-bold text-sm md:text-md text-gray-800 line-clamp-2 mb-1 group-hover:text-purple-700 transition-colors" title={book.name || 'Untitled Book'}>
                                    {book.name || 'Untitled Book'}
                                </h3>
                                <p className="text-xs text-gray-500 mb-2 line-clamp-1" title={book.author || ' '}>
                                    {book.author || 'অজ্ঞাত লেখক'}
                                </p>

                                {/* Price Display */}
                                <div className="mt-auto">
                                    {showPrice ? (
                                        book.discount > 0 ? (
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm md:text-base font-bold text-green-600">
                                                    ₹{finalPrice}
                                                </span>
                                                <span className="text-xs line-through text-gray-400">
                                                    ₹{book.sellPrice}
                                                </span>
                                            </div>
                                        ) : (
                                            <span className="text-sm md:text-base font-bold text-green-600">
                                                ₹{book.sellPrice || 0}
                                            </span>
                                        )
                                    ) : (
                                        <div className="min-h-[1.5rem]"></div> /* Spacer for alignment if no price */
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Mobile View All Button */}
            <div className="mt-8 text-center sm:hidden">
                <button 
                    onClick={() => router.push('/digital-library')}
                    className="w-full px-5 py-3 bg-purple-50 text-purple-700 font-semibold rounded-lg hover:bg-purple-100 transition-colors"
                >
                    আমাদের ই-লাইব্রেরি দেখুন <i className="fas fa-arrow-right ml-1"></i>
                </button>
            </div>
        </div>
    );
}