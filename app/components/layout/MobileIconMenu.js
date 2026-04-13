// components/layout/MobileIconMenu.js
"use client";

import Link from 'next/link';
import { useState } from 'react';

// --- Helper Components (Hamburger/Close Icons) ---
const HamburgerIcon = () => (
  <svg 
    className="w-6 h-6" 
    fill="none" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    strokeWidth="2" 
    viewBox="0 0 24 24" 
    stroke="currentColor"
  >
    <path d="M4 6h16M4 12h16M4 18h16"></path>
  </svg>
);

const CloseIcon = () => (
  <svg 
    className="w-6 h-6" 
    fill="none" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    strokeWidth="2" 
    viewBox="0 0 24 24" 
    stroke="currentColor"
  >
    <path d="M6 18L18 6M6 6l12 12"></path>
  </svg>
);

// --- MenuItem Component (for Sidebar) ---
const MenuItem = ({ href, iconClass, iconColor, label, onClick }) => (
    <Link 
      href={href} 
      onClick={onClick}
      className="flex items-center gap-4 p-3 text-stone-700 hover:bg-stone-100 hover:text-blue-600 transition-colors rounded-lg w-full"
    >
      <i className={`${iconClass} fa-2x ${iconColor} w-6 text-center`}></i>
      <span className="text-sm font-semibold">{label}</span>
    </Link>
);


// --- MobileIconMenu Component ---
export default function MobileIconMenu({ userRole, user }) {
  const [isOpen, setIsOpen] = useState(false);
  const toggleSidebar = () => setIsOpen(!isOpen);

  const closeSidebar = () => setIsOpen(false);

  return (
    <>
      {/* 1. HAMBURGER BUTTON (Visible only on small screens) */}
      <div className="sm:hidden fixed top-24 right-4 z-50"> 
        <button
          onClick={toggleSidebar}
          className="p-3 rounded-full bg-orange-500 text-white shadow-lg hover:bg-orange-600 transition-colors focus:outline-none"
          aria-label={isOpen ? "Close menu" : "Open menu"}
        >
          {isOpen ? <CloseIcon /> : <HamburgerIcon />}
        </button>
      </div>

      {/* 2. OVERLAY */}
      {isOpen && (
        <div 
          onClick={toggleSidebar}
          className="fixed inset-0 bg-black/50 z-40 sm:hidden" 
        ></div>
      )}

      {/* 3. SIDEBAR CONTAINER */}
      <div 
        className={`
          flex flex-col 
          fixed top-0 right-0 h-full w-64 p-4 bg-white shadow-xl z-50 
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : 'translate-x-full'} 
          sm:hidden 
        `}
      >
        <div className="flex flex-col gap-2 w-full pt-12"> 
          <h3 className="text-lg font-bold text-stone-800 border-b pb-2 mb-2">মেনু</h3>

          <MenuItem href="/" iconClass="fas fa-home" iconColor="text-orange-500" label="হোম" onClick={closeSidebar} />
          <MenuItem href="/blogs" iconClass="fas fa-blog" iconColor="text-red-500" label="আমাদের ব্লগ" onClick={closeSidebar} />
          <MenuItem href="/digital-library" iconClass="fas fa-swatchbook" iconColor="text-green-500" label="ই-বুক" onClick={closeSidebar} />
          
          {userRole === 'admin' && (
            <MenuItem href="/adminDashboard" iconClass="fas fa-user-shield" iconColor="text-blue-500" label="অ্যাডমিন" onClick={closeSidebar} />
          )}

          {userRole === 'operator' && (
            <MenuItem href="/operatorDashboard" iconClass="fas fa-user-cog" iconColor="text-teal-500" label="অপারেটর" onClick={closeSidebar} />
          )}

          {user && (
            <MenuItem href="/my-library" iconClass="fas fa-book-reader" iconColor="text-indigo-500" label="আমার ই-লাইব্রেরি" onClick={closeSidebar} />
          )}

          {user && (
            <MenuItem href="/subscription-status" iconClass="fas fa-star" iconColor="text-purple-500" label="আমার সাবস্ক্রিপশন" onClick={closeSidebar} />
          )}

          {user && userRole !== 'operator' && (
            <MenuItem href="/orders" iconClass="fas fa-receipt" iconColor="text-amber-500" label="ক্রয়ের বিবরণ" onClick={closeSidebar} />
          )}

          <MenuItem href="/about-us" iconClass="fas fa-info-circle" iconColor="text-sky-500" label="আমাদের সম্পর্কে" onClick={closeSidebar} />
          <MenuItem href="/privacy-policy" iconClass="fas fa-user-secret" iconColor="text-pink-500" label="গোপনীয়তা নীতি" onClick={closeSidebar} />
        </div>
      </div>
    </>
  );
}