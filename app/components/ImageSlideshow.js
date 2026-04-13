// app/components/ImageSlideshow.js
"use client";

import { useState, useEffect } from 'react';
import Image from 'next/image';

export default function ImageSlideshow({ images, title = "", interval = 5000 }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Auto-detect language from the title passed as a prop
  const isBengali = /[\u0980-\u09FF]/.test(title);
  const altLabel = isBengali ? "ব্যানার চিত্র" : "Banner image";

  useEffect(() => {
    if (!images || images.length <= 1) return;

    const timer = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex === images.length - 1 ? 0 : prevIndex + 1));
    }, interval);
    return () => clearInterval(timer);
  }, [images, interval]);

  // Handle "Blank/Not there" logic: Return null if images is missing or empty
  if (!images || images.length === 0) return null;

  return (
    <div className="relative w-full aspect-[4/1] my-8 shadow-lg rounded-lg overflow-hidden">
      {images.map((src, index) => (
        <Image
          key={src}
          src={src}
          alt={`${altLabel} ${index + 1}`}
          fill
          priority={index === 0}
          className={`
            object-cover transition-opacity duration-1000 ease-in-out
            ${index === currentIndex ? 'opacity-100' : 'opacity-0'}
          `}
        />
      ))}
    </div>
  );
}