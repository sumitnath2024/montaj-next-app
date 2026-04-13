// app/components/layout/OperatorSidebar.js
"use client";

import React from 'react'; // 👈 1. Import React
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, Fragment, cloneElement } from 'react'; // 👈 2. Import hooks
import { useAuth } from '../../context/AuthContext';
import { Dialog, Transition } from '@headlessui/react'; // 👈 3. Import Headless UI

// --- Helper component for each navigation link ---
const NavLink = ({ href, children, setIsOpen }) => { // 👈 Accept setIsOpen
  const pathname = usePathname();
  const isActive = pathname === href;
  return (
    <Link 
      href={href} 
      className={`block p-2 text-sm rounded-md transition-colors ${
        isActive ? 'bg-orange-500 font-semibold text-white' : 'hover:bg-stone-700 text-stone-300'
      }`}
      onClick={() => { if (setIsOpen) setIsOpen(false); }} // 👈 Close on click
    >
      {children}
    </Link>
  );
};

// --- Helper component for each collapsible submenu ---
const SubMenu = ({ title, icon, children, setIsOpen }) => { // 👈 Accept setIsOpen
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
        {/* 👇 Clone children to pass down setIsOpen */}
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
 * Reusable Sidebar Content component
 */
function SidebarContent({ setIsOpen }) { // 👈 Accept setIsOpen
  const { user, logout } = useAuth();
  
  return (
    <>
      <div className="text-center mb-4">
        <img 
          src={user?.photoURL || "/img/avatar-placeholder.png"} 
          alt="Profile" 
          className="w-20 h-20 rounded-full mx-auto mb-2 border-2 border-orange-500 object-cover" 
        />
        <p className="font-semibold text-stone-100">{user?.name || user?.email}</p>
        <p className="text-xs text-stone-400">Operator Panel</p> {/* 👈 Your Operator title */}
      </div>

      <nav className="flex flex-col space-y-2">
        {/* Your Operator links */}
        <SubMenu title="Transaction" icon="fa-exchange-alt" setIsOpen={setIsOpen}>
		      <NavLink href="/operatorDashboard/generate-bill">Generate Bill</NavLink>
        </SubMenu>

        <SubMenu title="Settings" icon="fa-cog" setIsOpen={setIsOpen}>
           <NavLink href="/operatorDashboard/profile">Profile</NavLink>
		   <NavLink href="/operatorDashboard/change-password">Change Password</NavLink>
        </SubMenu>
      </nav>
      
      <div className="mt-auto pt-4 border-t border-stone-700">
        <Link 
          href="/" 
          className="w-full text-left p-3 hover:bg-stone-700 rounded-md block transition-colors text-stone-300"
          onClick={() => { if (setIsOpen) setIsOpen(false); }} // 👈 Close on click
        >
            <i className="fas fa-globe w-6 text-center mr-2 text-stone-400"></i>Website Home
        </Link>
        <button 
          onClick={() => { logout(); if (setIsOpen) setIsOpen(false); }} // 👈 Close on click
          className="w-full text-left p-3 hover:bg-red-700 rounded-md transition-colors text-stone-300"
        >
          <i className="fas fa-sign-out-alt w-6 text-center mr-2 text-stone-400"></i>Logout
        </button>
      </div>
    </>
  );
}

/**
 * Main Sidebar component, now responsive
 */
export default function OperatorSidebar({ isOpen, setIsOpen }) { // 👈 Accept props
  return (
    <>
      {/* --- Mobile Sidebar --- */}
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
                    <button type="button" className="-m-2.5 p-2.5" onClick={() => setIsOpen(false)}>
                      <span className="sr-only">Close sidebar</span>
                      <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </Transition.Child>
                
                {/* Main Sidebar Content for Mobile */}
                <div className="w-full bg-stone-800 text-white flex flex-col p-4 space-y-2 overflow-y-auto">
                  <SidebarContent setIsOpen={setIsOpen} />
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </Dialog>
      </Transition.Root>

      {/* --- Desktop Sidebar --- */}
      <div className="hidden lg:flex w-64 bg-stone-800 text-white flex-col p-4 space-y-2 overflow-y-auto">
        {/* Pass null or a no-op function for setIsOpen on desktop 
            since links don't need to close anything. */}
        <SidebarContent setIsOpen={() => {}} />
      </div>
    </>
  );
}