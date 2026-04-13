// page.js
"use client";
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
// --- ADDED: Import useRouter for the back button functionality ---
import { useRouter } from 'next/navigation';
// Ensure your Firebase imports are correct for the client
import { db } from '../../../firebase/config';
import { doc, getDoc } from 'firebase/firestore'; 

import IconMenu from '../../components/layout/IconMenu';
import ImageViewerModal from '../../components/modals/ImageViewerModal';

export default function AuthorPage({ params }) {
  // --- ADDED: Initialize the router ---
  const router = useRouter(); 

  const resolvedParams = React.use(params);
  const { id } = resolvedParams;

  const [author, setAuthor] = useState(null);
  const [loading, setLoading] = useState(true);

  // State to manage the image viewer modal
  const [currentImageIndex, setCurrentImageIndex] = useState(null);

  // Create a single, flat list of all images for the modal
  const allImages = useMemo(() => {
    if (!author) return [];

    const images = [];

    // 1. Add author portrait
    if (author.authorImageUrl) {
      images.push({
        imageUrl: author.authorImageUrl,
        caption: author.name
      });
    }

    // 2. Add all book covers (uses the coverImageUrl merged in the useEffect)
    if (author.books) {
      // Filter the books again to ensure only those with images are in the modal array
      author.books.filter(book => book.coverImageUrl).forEach(book => {
        images.push({
          imageUrl: book.coverImageUrl,
          caption: book.title
        });
      });
    }

    return images;
  }, [author]);

  // Helper functions to open/close/navigate the modal
  const openModal = (index) => {
    setCurrentImageIndex(index);
  };

  const closeModal = () => {
    setCurrentImageIndex(null);
  };

  const navigateModal = (newIndex) => {
    setCurrentImageIndex(newIndex);
  };

  // This offset is 1 if the author image exists, 0 if not. Used for modal indexing.
  const authorImageOffset = useMemo(() => (author?.authorImageUrl ? 1 : 0), [author]);


  useEffect(() => {
    const fetchAuthorData = async () => {
      if (!id) return;
      setLoading(true);

      try {
        // 1. Fetch Author Document
        const authorRef = doc(db, 'authors', id);
        const authorDoc = await getDoc(authorRef);

        if (!authorDoc.exists()) {
          setAuthor(null);
          return;
        }

        let authorData = { id: authorDoc.id, ...authorDoc.data() };

        // 2. Fetch Book Cover URLs from book_inventory
        if (authorData.books && authorData.books.length > 0) {
          const bookPromises = authorData.books.map(async (book) => {
            if (book.bookId) {
              const bookInventoryRef = doc(db, 'book_inventory', book.bookId);
              const bookInventoryDoc = await getDoc(bookInventoryRef);

              if (bookInventoryDoc.exists()) {
                const inventoryData = bookInventoryDoc.data();
                // Merge the coverUrl into the book object as coverImageUrl
                return {
                  ...book,
                  coverImageUrl: inventoryData.coverUrl
                };
              }
            }
            // Return original book object if lookup fails
            return book;
          });

          // Wait for all book lookups to complete
          authorData.books = await Promise.all(bookPromises);
        }

        setAuthor(authorData);

      } catch (error) {
        console.error("Error fetching author data:", error);
        setAuthor(null);
      } finally {
        setLoading(false);
      }
    };

    fetchAuthorData();
  }, [id]); // Depend on id

  if (loading) return <div className="text-center py-20">Loading author details...</div>;
  if (!author) return <div className="text-center py-20">Author not found.</div>;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <IconMenu />
      
      {/* --- END: ADDED BACK BUTTON --- */}
      
      {/* Author Header */}
      <div className="bg-white rounded-xl shadow-lg p-8 mb-12 flex flex-col md:flex-row gap-8 items-start">
        <div className="w-full md:w-1/3 flex-shrink-0">
          <div className="aspect-square rounded-xl overflow-hidden border-4 border-stone-100 shadow-sm">
            {author.authorImageUrl ? (
              <img
                src={author.authorImageUrl}
                alt={author.name}
                className="w-full h-full object-cover cursor-pointer"
                onClick={() => openModal(0)} // Author image still opens modal at index 0
              />
            ) : (
              <div className="w-full h-full bg-stone-200 flex items-center justify-center text-stone-400">
                <i className="fas fa-user fa-5x"></i>
              </div>
            )}
          </div>
        </div>
        <div className="flex-grow">
          <h1 className="text-4xl font-bold text-stone-800 mb-4">{author.name}</h1>
          <div className="text-stone-500 mb-6 space-y-1">
            {author.dob && <p><i className="fas fa-birthday-cake mr-2 w-5"></i> জন্ম: {new Date(author.dob).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}</p>}
          </div>
          <div className="prose max-w-none text-stone-700">
            <h3 className="text-xl font-semibold mb-2">লেখক পরিচিতি</h3>
            <p className="whitespace-pre-line">{author.about || "No biography available."}</p>
          </div>
        </div>
      </div>

      {/* Author's Books */}
      <div className="mb-12">
        <h2 className="text-2xl font-bold text-stone-800 mb-6 border-b-2 border-orange-500 pb-2 inline-block">
          {author.name}-এর বইসমূহ ({author.books ? author.books.length : 0})
        </h2>

        {author.books && author.books.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">

            {author.books
              .filter(book => book.coverImageUrl) // Filter out books without a cover
              .map((book) => (

              // FIX: Wrap the entire book card in a Next.js Link
              <Link
                key={book.bookId}
                href={`/book/${book.bookId}`} // Navigate to the book's detail page
                passHref
              >
                <div
                  className="border rounded-lg shadow-sm overflow-hidden bg-white cursor-pointer group hover:shadow-lg transition-shadow"
                >
                  <div className="aspect-[2/3] w-full overflow-hidden">
                    <img
                      src={book.coverImageUrl}
                      alt={book.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <h3 className="p-3 text-center text-sm font-semibold text-stone-700 truncate">
                    {book.title}
                  </h3>
                </div>
              </Link>
            ))}

          </div>
        ) : (
          <p className="text-stone-500">এই লেখকের কোনো বই বর্তমানে স্টকে নেই।</p>
)}
      </div>

      {/* Render the modal if an image is selected */}
      {currentImageIndex !== null && (
        <ImageViewerModal
          images={allImages}
          // The book images in the modal start after the author image (index 0), 
          // so we calculate the index based on the filter results.
          currentIndex={currentImageIndex} 
          onClose={closeModal}
          onNavigate={navigateModal}
        />
      )}
    </div>
  );
}