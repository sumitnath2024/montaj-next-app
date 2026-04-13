// app/adminDashboard/blog/web-reader-blog/page.js
"use client";

import { useEffect, useRef, Suspense } from "react";
// MODIFIED: Added useRouter
import { useSearchParams, useRouter } from "next/navigation";
import ePub from "epubjs";

/**
 * A simple, clean EPUB viewer component.
 * (This component is unchanged)
 */
function SimpleEpubViewer({ url }) {
    const viewerRef = useRef(null);

    useEffect(() => {
        if (!url || !viewerRef.current) return;

        const book = ePub(url);
        const rendition = book.renderTo(viewerRef.current, {
            flow: "scrolled-continuous",
            width: "100%",
            height: "100vh",
            sandbox: "allow-scripts allow-same-origin", 
        });

        rendition.display();

        return () => {
            book?.destroy();
            rendition?.destroy();
        };
    }, [url]);

    return (
        <div 
            ref={viewerRef} 
            id="viewer" 
            className="w-full shadow-inner bg-white" 
            style={{ height: '100vh' }} 
        />
    );
}

/**
 * The main WebReaderBlog page component.
 * (This component is MODIFIED)
 */
function WebReaderBlog() {
    const searchParams = useSearchParams();
    const router = useRouter(); // <-- INITIALIZED ROUTER

    const epubUrl = searchParams.get('url');

    if (!epubUrl) {
        return (
            <div className="p-8 text-center text-red-500 text-lg">
                <p>Error: No EPUB URL provided.</p>
                {/* --- ADDED BACK BUTTON TO ERROR STATE --- */}
                <button 
                    onClick={() => router.back()} 
                    className="mt-4 bg-gray-500 text-white font-bold py-2 px-4 rounded hover:bg-gray-600"
                >
                    &larr; Go Back
                </button>
            </div>
        );
    }

    return (
        <div className="w-full">
            {/* --- ADDED BACK BUTTON --- */}
            <div className="w-full max-w-5xl mx-auto p-4 bg-gray-50">
                <button 
                    onClick={() => router.back()} 
                    className="bg-gray-500 text-white font-bold py-2 px-4 rounded hover:bg-gray-600"
                >
                    &larr; Go Back
                </button>
            </div>
            {/* --- END BACK BUTTON --- */}

            {/* The EPUB Viewer */}
            <div className="w-full max-w-5xl mx-auto">
                <SimpleEpubViewer url={epubUrl} />
            </div>
        </div>
    );
}

/**
 * We must wrap the page in <Suspense>
 * (This component is unchanged)
 */
export default function WebReaderBlogPage() {
    return (
        <Suspense fallback={
            <div className="flex justify-center items-center h-screen">
                <div className="w-16 h-16 border-4 border-t-transparent border-blue-500 rounded-full animate-spin"></div>
                <span className="ml-4 text-lg">Loading Book...</span>
            </div>
        }>
            <WebReaderBlog />
        </Suspense>
    );
}