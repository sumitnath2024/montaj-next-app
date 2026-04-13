// This component does not need "use client" unless it has hooks itself.

import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";

export default function DigitalLibraryContent({ children }) {
  // The Navbar here is now a child of DigitalLibraryProviders, so it will work.
  return (
    <>
      <Navbar />
      <main className="pt-20">
        {children}
      </main>
      <Footer />
    </>
  );
}