// app/adminDashboard/AdminDashboard.js
"use client";

import { useEffect, useState } from 'react'; // 👈 1. Import useState
import { useAuth } from '../context/AuthContext';
import { useRouter } from 'next/navigation';
// 🚨 2. Make sure this import path matches your file structure.
// Based on your files, it should be '../admin/Sidebar.js'
import Sidebar from '../components/layout/Sidebar.js'; 

export default function AdminDashboard({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // 👈 3. Add state

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) {
      router.push('/');
    }
  }, [user, loading, router]);

  if (loading || !user || user.role !== 'admin') {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-stone-100">
      {/* 👇 4. Pass state down to the Sidebar */}
      <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white shadow-sm p-4 flex items-center z-10">
          {/* 👇 5. Add the mobile hamburger button */}
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="text-stone-600 mr-4 lg:hidden" // 👈 Only show on mobile
            title="Open navigation"
          >
            {/* Hamburger Icon */}
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          
          <h1 className="text-xl font-semibold">Admin Dashboard</h1>
        </header>
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-stone-100 p-6">
          {children}
        </main>
      </div>
    </div>
  );
}