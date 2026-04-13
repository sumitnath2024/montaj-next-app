// app/components/ShareButtons.js
'use client'; // This must be a client component

import { usePathname } from 'next/navigation';
// --- 1. Import useState and the new FaCopy icon ---
import { useState } from 'react';
import { FaWhatsapp, FaFacebook, FaTwitter, FaCopy } from 'react-icons/fa';

export default function ShareButtons({ bookTitle }) {
  // --- 2. Add state to track if the link was copied ---
  const [copied, setCopied] = useState(false);

  // Get the current page's URL
  const pathname = usePathname();
  const url = `https://www.montajpublishinghouse.in${pathname}`; 
  
  // Create the share text
  const text = `Check out this image: "${bookTitle}"`;

  // Encode for safe use in URLs
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(text);

  // --- 3. Create the function to handle copying ---
  const handleCopy = async () => {
    try {
      // Use the browser's clipboard API to copy the URL
      await navigator.clipboard.writeText(url);
      setCopied(true);
      // Reset the "Copied!" message after 2 seconds
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy link: ', err);
      alert('Failed to copy link.');
    }
  };

  return (
    <div className="mt-8">
      <h3 className="text-lg font-semibold text-stone-700 mb-3">Share this Image:</h3>
      <div className="flex items-center gap-4">
        {/* -- WhatsApp Share -- */}
        <a
          href={`https://wa.me/?text=${encodedText}%20${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-green-500 hover:text-green-600 transition-transform hover:scale-110"
          aria-label="Share on WhatsApp"
        >
          <FaWhatsapp size={32} />
        </a>
        
        {/* -- Facebook Share -- */}
        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-700 transition-transform hover:scale-110"
          aria-label="Share on Facebook"
        >
          <FaFacebook size={32} />
        </a>
        
        {/* -- Twitter (X) Share -- */}
        <a
          href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-gray-800 hover:text-black transition-transform hover:scale-110"
          aria-label="Share on Twitter"
        >
          <FaTwitter size={32} />
        </a>

        {/* --- 4. Add the new Copy Link button --- */}
        <button
          type="button"
          onClick={handleCopy}
          className="text-gray-500 hover:text-gray-700 transition-all hover:scale-110"
          aria-label="Copy link"
        >
          {copied ? (
            // Show "Copied!" feedback
            <span className="text-sm font-semibold text-green-600">Copied!</span>
          ) : (
            // Show the copy icon
            <FaCopy size={30} />
          )}
        </button>
      </div>
    </div>
  );
}