// app/layout.js (The GLOBAL Root Layout)

import { Lora, Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";

// 1. Import the Providers component from your route group (or wherever you placed it).
import { Providers } from "./providers"; 

// 👇 ADDED LINE 1: Import Google Analytics from Next.js 👇
import { GoogleAnalytics } from '@next/third-parties/google';

// Font setup (remains the same)
const lora = Lora({ subsets: ["latin"], variable: "--font-lora" });
const noto = Noto_Sans_Bengali({ subsets: ["bengali"], variable: "--font-noto" });

export const metadata = {
  // --- Standard SEO Metadata ---
  title: 'মন্তাজ | Montaj Publishing House',
  description: 'Montaj Publishing House - Explore our diverse collection of books, featuring Montaj featured books, curated selections, and more. Find your next read today.',
  
  // --- Open Graph (OG) Metadata for Facebook, LinkedIn, etc. ---
  openGraph: {
    title: 'মন্তাজ | Montaj Publishing House',
    description: 'Explore our diverse collection of books, featuring Montaj featured books, curated selections, and more.',
    url: 'https://www.montajpublishinghouse.in/', 
    siteName: 'Montaj Publishing House',
    images: [
      {
        url: 'https://www.montajpublishinghouse.in/img/logo.jpg', 
        width: 1200, 
        height: 630, 
        alt: 'Montaj Publishing House Logo and Featured Books',
      },
    ],
    locale: 'en_US', 
    type: 'website',
  },

  // --- Twitter Card Metadata ---
  twitter: {
    card: 'summary_large_image', 
    title: 'মন্তাজ | Montaj Publishing House',
    description: 'Explore our diverse collection of books, featuring Montaj featured books, curated selections, and more.',
    creator: '@MontajPub', 
    site: '@MontajPub', 
    images: ['https://www.montajpublishinghouse.in/img/logo.jpg'], 
  },

  // --- Canonical Link ---
  alternates: {
    canonical: 'https://www.montajpublishinghouse.in/',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css" rel="stylesheet" />
      </head>
      <body className={`${lora.variable} ${noto.variable} font-sans bg-stone-50 text-stone-800`}>
        
        {/* 2. WRAP 'children' with <Providers> to make ModalContext available globally */}
        <Providers>
          {children} 
        </Providers>
        
      </body>
      
      {/* 👇 ADDED LINE 2: Add the Google Analytics component with your specific Measurement ID 👇 */}
      <GoogleAnalytics gaId="G-PWGFZLG5BB" />
      
    </html>
  );
}