// app/components/modals/BookDetailModal.js
"use client";

import { useModal } from '../../context/ModalContext';
import { useCallback, useState } from 'react';
import Image from 'next/image'; // ✅ 1. Import the Next.js Image component

// Simple XOR cipher for the shareable link
const encrypt = (text) => {
  if (!text) return '';
  const key = 13;
  return btoa([...text].map(c => String.fromCharCode(c.charCodeAt(0) ^ key)).join(''));
};

export default function BookDetailModal() {
  const { modalType, modalProps, closeModal, openModal } = useModal();
  const [copyStatus, setCopyStatus] = useState('Copy Encrypted Book Link');
  
  const { bookData } = modalProps;
  const shareUrl = bookData ? `https://www.montajpublishinghouse.in/?e=${encodeURIComponent(encrypt(bookData.id))}` : '';

  const handleCopyLink = useCallback(() => {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopyStatus('✅ Link Copied!');
      setTimeout(() => setCopyStatus('Copy Encrypted Book Link'), 2000);
    });
  }, [shareUrl]);

  if (modalType !== 'bookDetail' || !bookData) {
    return null;
  }
  
  const allImages = [bookData.coverUrl, ...(bookData.sampleUrls || [])].filter(Boolean);

  const handleImageClick = (startIndex) => {
    openModal('sampleViewer', { images: allImages, startIndex });
  };

  // ✅ 2. A more robust date formatting function
  const getFormattedDate = (timestamp) => {
    if (!timestamp) return 'N/A';
    try {
      // Handles both Firestore Timestamps (with .seconds) and standard date strings/objects
      const date = timestamp.seconds ? new Date(timestamp.seconds * 1000) : new Date(timestamp);
      // Check if the parsed date is valid
      if (isNaN(date.getTime())) return 'Invalid Date';
      return date.toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
      <div className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="p-4 border-b flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-800">{bookData.name}</h2>
          <button onClick={closeModal} className="text-gray-500 hover:text-gray-800 text-2xl">&times;</button>
        </div>
        
        {/* Modal Body */}
        <div className="p-6 overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-1 text-center">
              {/* ✅ 3. Replaced <img> with next/image <Image> */}
              <Image 
                src={bookData.coverUrl || '/img/placeholder.jpg'} 
                alt="Cover" 
                width={200}
                height={300}
                className="rounded shadow-lg w-full h-auto max-w-[200px] mx-auto object-contain"
              />
            </div>
            <div className="md:col-span-2 text-sm space-y-1 text-gray-700">
              <p><strong>English Name:</strong> {bookData.ename || 'N/A'}</p>
              <p><strong>Author:</strong> {bookData.author || 'N/A'} ({bookData.eauthor || 'N/A'})</p>
              <p><strong>Publisher:</strong> {bookData.publisher || 'N/A'} ({bookData.epublisher || 'N/A'})</p>
              <p><strong>Publishing Date:</strong> {getFormattedDate(bookData.publishingDate)}</p>
              <hr className="my-2"/>
              <p className="whitespace-pre-wrap"><strong>Description:</strong> {bookData.description || 'N/A'}</p>
              <p className="whitespace-pre-wrap"><strong>About Author:</strong> {bookData.authorBio || 'N/A'}</p>
              <hr className="my-2"/>
              <p><strong>Sell Price:</strong> ₹{bookData.sellPrice?.toFixed(2)} ({bookData.discount}% off) | <strong>Cost Price:</strong> ₹{bookData.costPrice?.toFixed(2)}</p>
              <p><strong>Taxes:</strong> CGST {bookData.cgst}% | IGST {bookData.igst}%</p>
              <p><strong>Stock:</strong> {bookData.quantity} {bookData.uom} (Min Qty: {bookData.minQty})</p>
              <p><strong>Location:</strong> {bookData.storeName} / {bookData.rackName}</p>
              <p><strong>Sub-Category:</strong> {bookData.subcategoryName}</p>
            </div>
          </div>
          
          {/* Sample Pages Gallery */}
          {allImages.length > 0 && (
            <div className="mt-4 pt-4 border-t">
              <h4 className="font-semibold mb-2 text-gray-800">Sample Pages:</h4>
              <div className="flex flex-wrap gap-2">
                {allImages.map((url, index) => (
                  <div key={index} className="h-32 w-24 relative cursor-pointer" onClick={() => handleImageClick(index)}>
                    {/* ✅ 3. Replaced <img> with next/image <Image> */}
                    <Image
                      src={url}
                      alt={index === 0 ? 'Cover Page' : `Sample ${index}`}
                      title={index === 0 ? 'Cover Page' : `Sample ${index}`} 
                      fill
                      className="object-contain border rounded hover:border-blue-500 transition-all"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
           
           {/* Encrypted Link Section */}
           <div className="mt-4 border-t pt-4 text-center">
             <button onClick={handleCopyLink} className="bg-blue-500 text-white font-bold py-2 px-4 rounded hover:bg-blue-600 mb-2 transition-colors">{copyStatus}</button>
             <input type="text" value={shareUrl} readOnly className="w-full p-2 border rounded bg-gray-100 text-center text-sm"/>
           </div>
        </div>
        
        {/* Modal Footer */}
        <div className="p-4 border-t text-right bg-gray-50 rounded-b-lg">
          <button onClick={closeModal} className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-2 px-6 rounded">Close</button>
        </div>
      </div>
    </div>
  );
}