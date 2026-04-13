// app/components/SocialShareButtons.js
"use client";

import { useState, useEffect } from 'react';
// --- 1. Import the Twitter icon ---
import { FaFacebook, FaWhatsapp, FaCopy, FaCheck, FaShareSquare, FaTwitter } from 'react-icons/fa';

// This is your custom SVG icon for the header
const ShareIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 mr-2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 4.186m0-4.186c.002-.001.004-.001.006 0a2.25 2.25 0 012.248 2.25c0 .002-.001.004-.001.006a2.25 2.25 0 01-2.248 2.25c-.002 0-.004-.001-.006 0a2.25 2.25 0 01-2.248-2.25c0-.002.001-.004.001-.006a2.25 2.25 0 012.248-2.25zM14.25 8.625a2.25 2.25 0 100 4.186m0-4.186a2.25 2.25 0 012.248 2.25c0 .002-.001.004-.001.006a2.25 2.25 0 01-2.248 2.25c-.002 0-.004-.001-.006 0a2.25 2.25 0 01-2.248-2.25c0-.002.001-.004.001-.006a2.25 2.25 0 012.248-2.25zM3.375 14.25a2.25 2.25 0 100 4.186m0-4.186c.002-.001.004-.001.006 0a2.25 2.25 0 012.248 2.25c0 .002-.001.004-.001.006a2.25 2.25 0 01-2.248 2.25c-.002 0-.004-.001-.006 0a2.25 2.25 0 01-2.248-2.25c0-.002.001-.004.001-.006a2.25 2.25 0 012.248-2.25z" />
    </svg>
);

export default function SocialShareButtons({ book }) {
    const [copyButtonText, setCopyButtonText] = useState('Copy Link');
    const [shareUrl, setShareUrl] = useState('');

    useEffect(() => {
        setShareUrl(window.location.href);
    }, []); 

    const encodedUrl = encodeURIComponent(shareUrl);
    // Use the un-encoded text for the native share API
    const shareText = `Check out this book: "${book.name}" by ${book.author}`;
    // Use the encoded text for URL parameters
    const encodedText = encodeURIComponent(shareText);

    const handleCopyLink = () => {
        if (!shareUrl) return; 
        navigator.clipboard.writeText(shareUrl).then(() => {
            setCopyButtonText('✅ Copied!');
            setTimeout(() => setCopyButtonText('Copy Link'), 2500);
        }).catch(err => {
            console.error('Failed to copy text: ', err);
            alert('Failed to copy link.');
        });
    };
    
    const handleNativeShare = () => {
        if (!shareUrl) return; 
        if (navigator.share) {
            navigator.share({
                title: book.name,
                text: shareText, // Pass un-encoded text here
                url: shareUrl, 
            }).catch(console.error);
        } else {
            handleCopyLink();
        }
    };

    if (!shareUrl) {
        return null; // Don't render anything until the client-side URL is ready
    }

    return (
        <div className="mt-8">
            <h3 className="font-serif text-xl font-semibold text-stone-800 mb-3 flex items-center">
                <ShareIcon />
                Share this Book
            </h3>
            <div className="flex flex-wrap items-center gap-4">
                
                {/* Facebook Icon Button */}
                <a 
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    aria-label="Share on Facebook"
                    className="p-3 rounded-full bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                >
                    <FaFacebook size={22} />
                </a>

                {/* WhatsApp Icon Button */}
                <a 
                    href={`https://wa.me/?text=${encodedText}%20${encodedUrl}`} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    aria-label="Share on WhatsApp"
                    className="p-3 rounded-full bg-green-500 text-white hover:bg-green-600 transition-colors"
                >
                    <FaWhatsapp size={22} />
                </a>

                {/* --- 2. ADDED Twitter (X) Icon Button --- */}
                <a 
                    href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`}
                    target="_blank" 
                    rel="noopener noreferrer" 
                    aria-label="Share on Twitter"
                    className="p-3 rounded-full bg-black text-white hover:bg-gray-800 transition-colors"
                >
                    <FaTwitter size={22} />
                </a>

                {/* Copy Link Icon Button (with state) */}
                <button 
                    onClick={handleCopyLink} 
                    aria-label="Copy Link"
                    className={`p-3 rounded-full text-white transition-colors ${
                        copyButtonText === '✅ Copied!' 
                        ? 'bg-green-600' 
                        : 'bg-stone-500 hover:bg-stone-600'
                    }`}
                >
                    {copyButtonText === '✅ Copied!' ? <FaCheck size={22} /> : <FaCopy size={22} />}
                </button>

                 {/* More... (Native Share) Icon Button */}
                <button 
                    onClick={handleNativeShare} 
                    aria-label="More share options"
                    className="p-3 rounded-full bg-purple-500 text-white hover:bg-purple-600 transition-colors md:hidden"
                >
                    <FaShareSquare size={22} />
                </button>
            </div>
        </div>
    );
}