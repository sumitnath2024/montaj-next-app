// app/components/BookImageGallery.js
"use client";

import { useState } from 'react'; // 👈 1. Import useState
import { useModal } from '../context/ModalContext';
import Image from 'next/image';

export default function BookImageGallery({ coverUrl, sampleUrls = [] }) {
  const { openModal } = useModal();
  
  // 👇 2. Create state to track the active image, starting with the cover
  const [activeImage, setActiveImage] = useState(coverUrl);

  const allImageUrls = [coverUrl, ...sampleUrls].filter(Boolean);

  // This function now finds the index of the currently shown image and opens the modal
  const handlePreviewClick = () => {
    const startIndex = allImageUrls.indexOf(activeImage);
    openModal('sampleViewer', { images: allImageUrls, startIndex: startIndex >= 0 ? startIndex : 0 });
  };

  return (
    <div className="col-span-1">
      <div 
        className="relative w-full aspect-[2/3] cursor-pointer"
        onClick={handlePreviewClick} // Clicking the main cover opens the viewer
      >
        <Image
          src={activeImage || "/img/placeholder.jpg"} // Use the activeImage state here
          alt="Book Cover"
          fill
          className="object-contain"
        />
      </div>
      
      {/* Sample Previews Section */}
      {allImageUrls.length > 1 && (
        <div className="mt-4">
          <h4 className="text-sm font-semibold text-stone-600 mb-2">নমুনা পাতা</h4>
          <div className="flex flex-wrap gap-2">
            {allImageUrls.map((url, index) => (
              <div 
                key={index}
                // 👇 3. Thumbnail click now updates the main image view
                onClick={(e) => { 
                  e.stopPropagation(); 
                  setActiveImage(url); 
                }} 
                // Highlight the active thumbnail
                className={`relative w-16 h-20 rounded-md overflow-hidden cursor-pointer border-2 transition-colors ${
                  activeImage === url ? 'border-orange-500' : 'border-transparent hover:border-stone-400'
                }`}
              >
                <Image src={url} alt={`Sample ${index + 1}`} fill className="object-cover" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}