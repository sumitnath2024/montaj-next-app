"use client";
import React, { useState, useEffect } from 'react';
import { db } from '../../firebase/config';
import Link from 'next/link'; // Import Link
// We no longer need useRouter for this
// import { useRouter } from 'next/navigation';

export default function ImageGallerySection() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  // const router = useRouter(); // No longer needed

  useEffect(() => {
    const fetchImages = async () => {
      try {
        // Fetch only the latest 8 images for the homepage section
        const snapshot = await db.collection('gallery').orderBy('createdAt', 'desc').limit(8).get();
        const fetchedImages = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setImages(fetchedImages);
      } catch (error) {
        console.error("Error fetching gallery:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchImages();
  }, []);

  if (loading) return null;
  if (images.length === 0) return null;

  return (
    <section className="my-16">
       <div className="flex justify-between items-end mb-8 border-b-2 border-orange-500 pb-2">
         <h2 className="text-2xl font-bold text-stone-800">
            চিত্রশালা
         </h2>
		{/* Use the ID of the first image (images[0]) which is the latest one */}
         <Link 
           href={`/gallery/${images[0].id}`} 
           className="text-orange-600 hover:text-orange-700 font-semibold text-sm flex items-center"
         >
            সব দেখুন <i className="fas fa-arrow-right ml-2"></i>
         </Link>
       </div>

       {/* Grid Layout */}
       <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
         {images.map((img) => (
           // --- CHANGE IS HERE ---
           // We replaced the <div> and onClick with a <Link> component
           <Link 
             href={`/gallery/${img.id}`} // This links to the new detail page
             key={img.id} 
             className="relative aspect-square overflow-hidden rounded-xl cursor-pointer group bg-stone-100"
             // The onClick handler is removed
           >
             {img.imageUrl ? (
               <>
                 <img 
                   src={img.imageUrl} 
                   alt={img.caption || "Gallery Image"} 
                   className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                   loading="lazy"
                 />
                 <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-20 transition-opacity duration-300 pointer-events-none"></div>
               </>
             ) : (
               <div className="flex items-center justify-center h-full text-stone-300">
                 <i className="fas fa-image fa-3x"></i>
               </div>
             )}
           </Link>
           // --- END OF CHANGE ---
         ))}
       </div>
    </section>
  );
}