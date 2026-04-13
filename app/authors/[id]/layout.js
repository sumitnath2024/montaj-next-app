// app/(main)/layout.js (Main Route Group Layout)
// NOTE: This must also be a Client Component if it uses hooks/context, or if ReviewBanner is a client component.
"use client"; 

import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";


export default function MainLayout({ children }) {
  return (
    <>
      <Navbar />
      <main className="pt-20">
        {children} {/* This is the content for / and other /(main) routes */}
      </main>
      <Footer />    
      
    </>
  );
}