// app/order-success/page.js
"use client";

import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useCart } from '../context/CartContext';
import * as htmlToImage from 'html-to-image';
import { jsPDF } from 'jspdf';

function SuccessContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { clearCart } = useCart(); 
    const hasCleared = useRef(false); 
    
    // ✨ Create a reference to the area we want to convert to PDF
    const slipRef = useRef(null);
    const [isDownloading, setIsDownloading] = useState(false);

    const displayOrderNumber = searchParams.get('orderNumber');
    const status = searchParams.get('status');
    const shouldClear = searchParams.get('clear'); 

    useEffect(() => {
        if (shouldClear === 'true' && !hasCleared.current) {
            console.log("Order success: Clearing cart.");
            hasCleared.current = true; 
            clearCart(); 
            
            const newParams = new URLSearchParams(searchParams.toString());
            newParams.delete('clear');
            router.replace(`/order-success?${newParams.toString()}`, { scroll: false });
        }
    }, [shouldClear, clearCart, router, searchParams]);

    // ✨ NEW PDF DOWNLOAD FUNCTION
const downloadPDF = async () => {
        if (!slipRef.current) return;
        setIsDownloading(true);

        try {
            // Temporarily hide elements with 'no-print' class
            const noPrintElements = slipRef.current.querySelectorAll('.no-print');
            noPrintElements.forEach(el => el.style.display = 'none');

            // ✅ Generate image with fonts skipped to bypass CORS
            const dataUrl = await htmlToImage.toPng(slipRef.current, { 
                pixelRatio: 2, 
                backgroundColor: '#ffffff',
                skipFonts: true, 
                fontEmbedCSS: '',
            });

            // Restore the hidden elements immediately
            noPrintElements.forEach(el => el.style.display = '');

            // Convert to PDF
            const img = new Image();
            img.src = dataUrl;
            
            // Wait for image to load to get dimensions
            await new Promise((resolve) => {
                img.onload = resolve;
            });

            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (img.height * pdfWidth) / img.width;
            
            pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`Order_Slip_${displayOrderNumber || 'Success'}.pdf`);
            
        } catch (error) {
            console.error("Error generating PDF:", error);
            alert("Failed to download slip. Please try again.");
            // Restore display if it fails mid-process
            const noPrintElements = slipRef.current.querySelectorAll('.no-print');
            noPrintElements.forEach(el => el.style.display = '');
        } finally {
            setIsDownloading(false);
        }
    };

    if (status !== 'SUCCESS') {
        return (
            <div className="text-center">
                 <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
                    <i className="fas fa-times text-4xl text-red-600"></i>
                </div>
                <h1 className="text-3xl font-bold font-serif text-stone-800 mt-6 mb-4">Order Failed</h1>
                <p className="text-stone-600 mb-8">
                    There was an issue processing your payment. Please try again.
                </p>
                <Link href="/checkout" className="bg-orange-500 text-white font-bold py-3 px-6 rounded-lg hover:bg-orange-600 transition-colors">
                    Try Again
                </Link>
            </div>
        );
    }

    return (
        // ✨ Attach the ref to the main container
        <div className="text-center" ref={slipRef}>
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <i className="fas fa-check text-4xl text-green-600"></i>
            </div>
            <h1 className="text-3xl font-bold font-serif text-stone-800 mt-6 mb-4">Thank you for your order!</h1>
            <p className="text-stone-600 mb-2">
                Your order has been placed successfully.
            </p> 
            
            {displayOrderNumber ? (
                <p className="text-lg text-stone-800 font-semibold mb-8">
                    Your Order No: <span className="text-orange-600">{displayOrderNumber}</span>
                </p>
            ) : null}
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 no-print">
                <Link href="/" className="w-full sm:w-auto bg-orange-500 text-white font-bold py-3 px-6 rounded-lg hover:bg-orange-600 transition-colors">
                    Continue Shopping
                </Link>
                
                {/* ✨ Updated button to call downloadPDF */}
                <button 
                  onClick={downloadPDF}
                  disabled={isDownloading}
                  className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold py-3 px-6 rounded-lg transition-colors flex items-center justify-center"
                >
                  {isDownloading ? (
                      <><i className="fas fa-spinner fa-spin mr-2"></i> Generating PDF...</>
                  ) : (
                      <><i className="fas fa-download mr-2"></i> Download Slip</>
                  )}
                </button>
            </div>
            
            <div className="mt-8 pt-6 border-t border-stone-200 no-print">
                <p className="text-sm text-stone-600">
                    <strong>Note:</strong> Please download your order slip for future communication.
                </p>
                <p className="text-sm text-stone-600 mt-1">
                    <strong>দ্রষ্টব্য:</strong> ভবিষ্যতের যোগাযোগের জন্য আপনার অর্ডার স্লিপটি ডাউনলোড করুন।
                </p>
            </div>
        </div>
    );
}

// Main page component
export default function OrderSuccessPage() {
    return (
        <div className="bg-stone-50 min-h-screen flex items-center justify-center p-6">
            <div className="bg-white p-10 rounded-xl shadow-lg max-w-lg w-full">
                <Suspense fallback={<div className="text-center"><i className="fas fa-spinner fa-spin text-3xl"></i></div>}>
                    <SuccessContent />
                </Suspense>
            </div>
        </div>
    );
}