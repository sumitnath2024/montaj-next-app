// app/admin/Sidebar.js
"use client";

import React from 'react'; // 👈 Add this line
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, Fragment, cloneElement } from 'react'; // 👈 Import cloneElement
import { useAuth } from '../../context/AuthContext';
import { Dialog, Transition } from '@headlessui/react'; // 👈 1. Import Headless UI

// --- Helper component for each navigation link ---
// (No changes needed from your original)
const NavLink = ({ href, children, setIsOpen }) => { // 👈 1. Accept setIsOpen
  const pathname = usePathname();
  const isActive = pathname === href;
  return (
    <Link 
      href={href} 
      className={`block p-2 text-sm rounded-md transition-colors ${
        isActive ? 'bg-orange-500 font-semibold text-white' : 'hover:bg-stone-700 text-stone-300'
      }`}
      onClick={() => { if (setIsOpen) setIsOpen(false); }} // 👈 2. Add onClick to close panel
    >
      {children}
    </Link>
  );
};

// --- Helper component for each collapsible submenu ---
// (No changes needed from your original)
const SubMenu = ({ title, icon, children, setIsOpen }) => { // 👈 1. Accept setIsOpen
  const [isOpen, setIsOpenSub] = useState(false);
  return (
    <div>
      <button 
        onClick={() => setIsOpenSub(!isOpen)} 
        className="w-full flex justify-between items-center text-left p-3 hover:bg-stone-700 rounded-md transition-colors"
      >
        <span className="text-stone-100"><i className={`fas ${icon} w-6 text-center mr-2 text-stone-400`}></i>{title}</span>
        <i className={`fas fa-chevron-down text-xs text-stone-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}></i>
      </button>
      {isOpen && <div className="pl-8 flex flex-col space-y-1 mt-1">
        {/* 👇 2. Clone children to pass down setIsOpen */}
        {React.Children.map(children, (child) => {
          if (React.isValidElement(child)) {
            return cloneElement(child, { setIsOpen });
          }
          return child;
        })}
      </div>}
    </div>
  );
};


/**
 * 2. We move the actual sidebar content into its own component
 * so we can reuse it for both mobile and desktop.
 */
function SidebarContent({ setIsOpen }) { // 👈 1. Accept setIsOpen
  const { user, logout } = useAuth();
  
  return (
    <>
      {/* Profile Section */}
      <div className="text-center mb-4">
        <img 
          src={user?.photoURL || "/img/avatar-placeholder.png"} 
          alt="Profile" 
          className="w-20 h-20 rounded-full mx-auto mb-2 border-2 border-orange-500 object-cover" 
        />
        <p className="font-semibold text-stone-100">{user?.name || user?.email}</p>
        <p className="text-xs text-stone-400">Admin Panel</p>
      </div>

      {/* Navigation Links from your original file */}
      <nav className="flex flex-col space-y-2">
        <SubMenu title="Create" icon="fa-plus-circle" setIsOpen={setIsOpen}> {/* 👈 2. Pass setIsOpen */}
          <NavLink href="/adminDashboard/category">Category</NavLink>
		  <NavLink href="/adminDashboard/storage">Storage</NavLink>
		  <NavLink href="/adminDashboard/suppliers">Suppliers</NavLink>
          <NavLink href="/adminDashboard/inventory">Inventory</NavLink>
          <NavLink href="/adminDashboard/assign-books">Assign Books</NavLink>
          <NavLink href="/adminDashboard/blog">Blog Publish</NavLink>
          
          {/* --- 👇 NEW LINKS ADDED HERE --- */}
          <NavLink href="/adminDashboard/epub-library">e-Book Publish</NavLink>
          <NavLink href="/adminDashboard/author-details">Author Details</NavLink>
          <NavLink href="/adminDashboard/image-gallery">Image Gallery</NavLink>
          {/* --- 👆 NEW LINKS ADDED HERE --- */}

        </SubMenu>

        <SubMenu title="Transaction" icon="fa-exchange-alt" setIsOpen={setIsOpen}> {/* 👈 2. Pass setIsOpen */}
		  <NavLink href="/adminDashboard/purchase-order">Purchase Order</NavLink>
		  <NavLink href="/adminDashboard/material-receive">Material Receive</NavLink>
		  <NavLink href="/adminDashboard/generate-bill">Generate Bill</NavLink>
          <NavLink href="/adminDashboard/online-orders">Online Orders</NavLink>
          {/* 👇 NEW LINK ADDED HERE */}
          <NavLink href="/adminDashboard/enquiry">Enquiry</NavLink>
          {/* 👆 NEW LINK ADDED HERE */}
		  <NavLink href="/adminDashboard/scrap-material">Issue & Scrap Material</NavLink>		  
        </SubMenu>

        <SubMenu title="Report" icon="fa-chart-line" setIsOpen={setIsOpen}> {/* 👈 2. Pass setIsOpen */}
          <NavLink href="/adminDashboard/inventory-report">Inventory Report</NavLink>
		  <NavLink href="/adminDashboard/total-sales-report">Total Sell</NavLink>
		  <NavLink href="/adminDashboard/online-sales-report">Total Online Sell</NavLink>
		  <NavLink href="/adminDashboard/total-purchase-report">Total Purchase</NavLink>
		  <NavLink href="/adminDashboard/material-receive-report">Material Receipt</NavLink>
		  <NavLink href="/adminDashboard/supplier-payments-report">Total Supplier Payment</NavLink>
          <NavLink href="/adminDashboard/customers">All Customers</NavLink>
          <NavLink href="/adminDashboard/users">All Users</NavLink>
        </SubMenu>
        
        <SubMenu title="Settings" icon="fa-cog" setIsOpen={setIsOpen}> {/* 👈 2. Pass setIsOpen */}
           <NavLink href="/adminDashboard/profile">Profile</NavLink>
		   <NavLink href="/adminDashboard/change-password">Change Password</NavLink>
           <a 
             href="https://www.rrsoftware.ind.in/payment.html" 
             target="_blank" 
             rel="noopener noreferrer" 
             className="block p-2 text-sm rounded-md hover:bg-stone-700 text-stone-300"
             onClick={() => { if (setIsOpen) setIsOpen(false); }} // 👈 3. Add onClick
           >
             Renew Subscription
           </a>
		   <NavLink href="/adminDashboard/notifications">Send Notifications</NavLink>
        </SubMenu>
      </nav>
      
      {/* Footer Section from your original file */}
      <div className="mt-auto pt-4 border-t border-stone-700">
        <Link 
          href="/" 
          className="w-full text-left p-3 hover:bg-stone-700 rounded-md block transition-colors text-stone-300"
          onClick={() => { if (setIsOpen) setIsOpen(false); }} // 👈 3. Add onClick
        >
            <i className="fas fa-globe w-6 text-center mr-2 text-stone-400"></i>Website Home
        </Link>
        <button 
          onClick={() => { logout(); if (setIsOpen) setIsOpen(false); }} // 👈 4. Add to logout
          className="w-full text-left p-3 hover:bg-red-700 rounded-md transition-colors text-stone-300"
        >
          <i className="fas fa-sign-out-alt w-6 text-center mr-2 text-stone-400"></i>Logout
        </button>
      </div>
    </>
  );
}

/**
 * 3. This is the new Sidebar component.
 * It accepts props and renders the correct layout.
 */
export default function Sidebar({ isOpen, setIsOpen }) {
  return (
    <>
      {/* --- Mobile Sidebar (using Headless UI Dialog) --- */}
      <Transition.Root show={isOpen} as={Fragment}>
        <Dialog as="div" className="relative z-50 lg:hidden" onClose={setIsOpen}>
          
          {/* Backdrop */}
          <Transition.Child
            as={Fragment}
            enter="transition-opacity ease-linear duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="transition-opacity ease-linear duration-300"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-gray-900/80" />
          </Transition.Child>

          {/* Panel */}
          <div className="fixed inset-0 flex">
            <Transition.Child
              as={Fragment}
              enter="transition ease-in-out duration-300 transform"
              enterFrom="-translate-x-full"
              enterTo="translate-x-0"
              leave="transition ease-in-out duration-300 transform"
              leaveFrom="translate-x-0"
              leaveTo="-translate-x-full"
            >
              <Dialog.Panel className="relative mr-16 flex w-full max-w-xs flex-1">
                {/* Close button */}
                <Transition.Child
                  as={Fragment}
                  enter="ease-in-out duration-300"
                  enterFrom="opacity-0"
                  enterTo="opacity-100"
                  leave="ease-in-out duration-300"
                  leaveFrom="opacity-100"
                  leaveTo="opacity-0"
                >
                  <div className="absolute left-full top-0 flex w-16 justify-center pt-5">
                    {/* 👇 FIX: Was typeButton="..." should be type="button" and className="..." */}
                    <button type="button" className="-m-2.5 p-2.5" onClick={() => setIsOpen(false)}>
                      <span className="sr-only">Close sidebar</span>
                      {/* Close Icon (X) */}
                      <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </Transition.Child>
                
                {/* Main Sidebar Content for Mobile */}
                <div className="w-full bg-stone-800 text-white flex flex-col p-4 space-y-2 overflow-y-auto">
                  <SidebarContent setIsOpen={setIsOpen} /> {/* 👈 Pass setIsOpen */}
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </Dialog>
      </Transition.Root>

      {/* --- Desktop Sidebar --- */}
      {/* This is hidden on mobile (hidden) and shown on large screens (lg:block) */}
      <div className="hidden lg:flex w-64 bg-stone-800 text-white flex-col p-4 space-y-2 overflow-y-auto">
        <SidebarContent setIsOpen={setIsOpen} /> {/* 👈 Pass setIsOpen */}
      </div>
    </>
  );
}