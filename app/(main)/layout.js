// app/(main)/layout.js
"use client"; 

import { Toaster } from 'react-hot-toast';
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import ReviewBanner from "../components/ReviewBanner";
import FloatingActions from "../components/layout/FloatingActions"; 
import EnquirySection from "../components/layout/EnquirySection"; // Import the new section

export default function MainLayout({ children }) {
  return (
    <>
      <Toaster position="top-center" reverseOrder={false} />

      <Navbar />

      {/* FloatingActions now only contains the WhatsApp button */}
      <FloatingActions />

      <main className="pt-20">
        {children}
      </main>

      {/* NEW SECTION ADDED HERE */}
      <EnquirySection />

      <Footer />
      <ReviewBanner />
    </>
  );
}