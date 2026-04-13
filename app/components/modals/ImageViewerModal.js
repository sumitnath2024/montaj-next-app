// app/components/modals/ImageViewerModal.js
"use client";

import React, { useEffect } from 'react';

// You can use simple SVG icons or install react-icons
const CloseIcon = () => (
  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const ChevronLeftIcon = () => (
  <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
  </svg>
);

export default function ImageViewerModal({ images, currentIndex, onClose, onNavigate }) {
  const currentImage = images[currentIndex];

  const goToPrevious = () => {
    if (currentIndex > 0) {
      onNavigate(currentIndex - 1);
    }
  };

  const goToNext = () => {
    if (currentIndex < images.length - 1) {
      onNavigate(currentIndex + 1);
    }
  };

  // Add keyboard navigation (Escape, Left Arrow, Right Arrow)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        goToPrevious();
      } else if (e.key === 'ArrowRight') {
        goToNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [currentIndex]); // Re-bind effect if currentIndex changes

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-90"
      onClick={onClose} // Close modal on background click
    >
      {/* Stop propagation on container to prevent bg click */}
      <div className="relative w-full h-full flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
        
        {/* Close Button (Top Right) */}
        <button
          className="absolute top-4 right-4 text-white z-20 p-2 rounded-full bg-black bg-opacity-30 hover:bg-opacity-60 transition-all"
          onClick={onClose}
        >
          <CloseIcon />
        </button>

        {/* Previous Button */}
        {currentIndex > 0 && (
          <button
            className="absolute left-4 sm:left-10 text-white z-20 p-2 rounded-full bg-black bg-opacity-30 hover:bg-opacity-60 transition-all"
            onClick={goToPrevious}
          >
            <ChevronLeftIcon />
          </button>
        )}

        {/* Next Button */}
        {currentIndex < images.length - 1 && (
          <button
            className="absolute right-4 sm:right-10 text-white z-20 p-2 rounded-full bg-black bg-opacity-30 hover:bg-opacity-60 transition-all"
            onClick={goToNext}
          >
            <ChevronRightIcon />
          </button>
        )}

        {/* Image and Caption */}
        <div className="relative max-w-screen-lg max-h-screen-80 flex flex-col items-center">
          <img
            src={currentImage.imageUrl}
            alt={currentImage.caption || "Gallery"}
            className="max-w-full max-h-[85vh] object-contain rounded-lg"
          />
          {currentImage.caption && (
            <p className="text-white text-lg mt-4 text-center px-4">
              {currentImage.caption}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}