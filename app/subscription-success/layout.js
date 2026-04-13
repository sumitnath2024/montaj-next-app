// app/(main)/layout.js
"use client"; 

import { Toaster } from 'react-hot-toast'; // 1. Import Toaster
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import ReviewBanner from "../components/ReviewBanner";

export default function MainLayout({ children }) {
  return (
    <>
      {/* 2. Add the Toaster component here */}
      <Toaster position="top-center" reverseOrder={false} />

      <Navbar />
      <main className="pt-20">
        {children}
      </main>
      <Footer />
      <ReviewBanner /> 
    </>
  );
}