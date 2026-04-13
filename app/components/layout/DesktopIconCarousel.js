// components/layout/DesktopIconCarousel.js
"use client";

import Link from 'next/link';
import { useRef, useState } from 'react';

// --- IconItem Component ---
const IconItem = ({ href, iconClass, iconColor, label, isDragging }) => {

    const handleClickPreventDrag = (e) => {
        // Prevent navigation if a drag was detected
        if (isDragging) {
            e.preventDefault(); 
        }
    };

    return (
        <Link 
            href={href} 
            onClick={handleClickPreventDrag} 
            className="flex flex-col items-center justify-center text-center gap-2 text-stone-600 hover:text-blue-500 transition-colors w-28 flex-shrink-0"
        >
            <i className={`${iconClass} fa-2x ${iconColor}`}></i>
            <span className="text-xs font-semibold">{label}</span>
        </Link>
    );
};

// --- DesktopIconCarousel Component ---
export default function DesktopIconCarousel({ userRole, user }) {
  
  // --- Refs and State for Draggable Carousel ---
  const sliderRef = useRef(null);
  const [isDown, setIsDown] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  // Drag detection state
  const [isDragging, setIsDragging] = useState(false); 
  const DRAG_THRESHOLD = 5; 

  const handleMouseDown = (e) => {
    if (!sliderRef.current) return; 
    
    setIsDragging(false); 
    setIsDown(true);
    sliderRef.current.classList.add('active');
    setStartX(e.pageX); 
    setScrollLeft(sliderRef.current.scrollLeft);
  };

  const handleMouseLeave = () => {
    if (!sliderRef.current) return;
    setIsDown(false);
    sliderRef.current.classList.remove('active');
  };

  const handleMouseUp = () => {
    if (!sliderRef.current) return;
    setIsDown(false);
    sliderRef.current.classList.remove('active');
    setTimeout(() => setIsDragging(false), 50); 
  };

  const handleMouseMove = (e) => {
    if (!isDown || !sliderRef.current) return;
    
    const x = e.pageX; 
    const distance = Math.abs(x - startX);

    if (distance > DRAG_THRESHOLD) {
        e.preventDefault(); 
        setIsDragging(true); 
        
        const walk = (x - startX) * 2; 
        sliderRef.current.scrollLeft = scrollLeft - walk;
    }
  };

  return (
    // 'hidden sm:flex' ensures this is only visible on large screens
    <div 
      ref={sliderRef}
      className="hidden sm:flex flex-nowrap items-center justify-start sm:justify-center gap-4 sm:gap-8 my-8 py-4 border-y border-stone-200 overflow-x-auto cursor-grab select-none active:cursor-grabbing scrollbar-hide"
      onMouseDown={handleMouseDown}
      onMouseLeave={handleMouseLeave}
      onMouseUp={handleMouseUp}
      onMouseMove={handleMouseMove}
    >
      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
      
      {/* Icon Items */}
      <IconItem href="/" iconClass="fas fa-home" iconColor="text-orange-500" label="হোম" isDragging={isDragging} />
      <IconItem href="/blogs" iconClass="fas fa-blog" iconColor="text-red-500" label="আমাদের ব্লগ" isDragging={isDragging} />
      <IconItem href="/digital-library" iconClass="fas fa-swatchbook" iconColor="text-green-500" label="ই-বুক" isDragging={isDragging} />
      
      {userRole === 'admin' && (
        <IconItem href="/adminDashboard" iconClass="fas fa-user-shield" iconColor="text-blue-500" label="অ্যাডমিন" isDragging={isDragging} />
      )}

      {userRole === 'operator' && (
        <IconItem href="/operatorDashboard" iconClass="fas fa-user-cog" iconColor="text-teal-500" label="অপারেটর" isDragging={isDragging} />
      )}

      {user && (
        <IconItem href="/my-library" iconClass="fas fa-book-reader" iconColor="text-indigo-500" label="আমার ই-লাইব্রেরি" isDragging={isDragging} />
      )}

      {user && (
        <IconItem href="/subscription-status" iconClass="fas fa-star" iconColor="text-purple-500" label="আমার সাবস্ক্রিপশন" isDragging={isDragging} />
      )}
      
      {user && userRole !== 'operator' && (
        <IconItem href="/orders" iconClass="fas fa-receipt" iconColor="text-amber-500" label="ক্রয়ের বিবরণ" isDragging={isDragging} />
      )}
      
      <IconItem href="/about-us" iconClass="fas fa-info-circle" iconColor="text-sky-500" label="আমাদের সম্পর্কে" isDragging={isDragging} />
      
      <IconItem href="/privacy-policy" iconClass="fas fa-user-secret" iconColor="text-pink-500" label="গোপনীয়তা নীতি" isDragging={isDragging} />
    </div>
  );
}