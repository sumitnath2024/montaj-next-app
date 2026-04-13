// app/components/layout/Navbar.js
"use client";

import Image from 'next/image';
import Link from 'next/link';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../context/ModalContext';
import { useCart } from '../../context/CartContext';

export default function Navbar({ 
  onSearchToggle, 
  isSearchEnabled = false, 
  isSearchVisible = false, 
  searchComponent,         
  filterButton             
}) {
  const { user, logout } = useAuth();
  const { openModal } = useModal();
  const { cartItems } = useCart();

  const cartCount = cartItems.reduce((total, item) => total + item.quantityInCart, 0);

  return (
    <header id="main-navbar" className="fixed top-0 left-0 w-full bg-white/80 backdrop-blur-lg shadow-sm z-50 border-b border-stone-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        
        {/* --- TOP ROW --- */}
        <div className="flex h-20 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <Image src="/img/logo.png" alt="Montaj Logo" width={80} height={80} />
            <span className="font-serif text-lg font-semibold text-stone-800 hidden lg:block">মন্তাজ | Montaj</span>
          </Link>

          {/* DESKTOP SEARCH (Unchanged) */}
          {isSearchVisible && (
            <div className="hidden md:flex flex-grow items-center gap-2 max-w-2xl">
               <div className="flex-grow">{searchComponent}</div>
               {filterButton}
            </div>
          )}
          
          <div className="flex items-center gap-3 sm:gap-6 shrink-0">
            {isSearchEnabled && (
			<button 
					onClick={onSearchToggle} 
					className={`transition-colors cursor-pointer ${isSearchVisible ? 'text-orange-600' : 'text-stone-500'}`}
				  >
					  <i className={`fas ${isSearchVisible ? 'fa-times' : 'fa-search'} text-xl`}></i>
				  </button>
            )}
            <Link href="/checkout" className="text-stone-500 relative">
              <i className="fas fa-shopping-cart text-xl"></i>
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-3 flex h-5 w-5 items-center justify-center rounded-full bg-orange-500 text-xs font-bold text-white">
                  {cartCount}
                </span>
              )}
            </Link>
            {!user ? (
              <button onClick={() => openModal('login')} className="text-stone-600 text-sm font-semibold">
                <i className="fas fa-sign-in-alt text-base"></i> <span className="hidden sm:inline">যোগ দিন</span>
              </button>
            ) : (
<div className="flex flex-col items-end sm:flex-row sm:items-center sm:gap-4">
      {/* User Name (Larger font) */}
      <span className="text-sm sm:text-base font-bold text-stone-800">
        {user.name.split(' ')[0]}
      </span>
      
      {/* Logout Button (Larger font + Pointer cursor) */}
      <button 
        onClick={logout} 
        className="text-red-600 text-sm sm:text-base font-semibold cursor-pointer hover:underline"
      >
        লগআউট
      </button>
  </div>
            )}
          </div>
        </div>

        {/* --- MOBILE SEARCH ROW --- */}
        {isSearchVisible && (
          <div className="flex md:hidden items-center gap-2 pb-4 flex-nowrap"> 
            {/* Filter Button on the left */}
            <div className="shrink-0">
              {filterButton}
            </div>
            
            {/* 🎯 Shortened Search Field (Matching image image_a32120.png) */}
            <div className="w-[62%] min-w-0">
              {searchComponent}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}