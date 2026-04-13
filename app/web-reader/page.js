// app/blog-reader/page.js
"use client";

import { useEffect, useRef, Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import ePub from "epubjs";
import IconMenu from '../components/layout/IconMenu';
import useBlogStats from '../components/useBlogStats'; 
import FeedbackModal from '../components/modals/FeedbackModal'; 

/**
 * A simple, clean viewer component for blog content delivered via EPUB format.
 */
function SimpleEpubViewer({ url }) {
    const viewerRef = useRef(null);

    useEffect(() => {
        if (!url || !viewerRef.current) return;

        // Assumes blog content is wrapped in a simple EPUB file
        const book = ePub(url);
        const rendition = book.renderTo(viewerRef.current, {
            flow: "scrolled-continuous",
            width: "100%",
            height: "100vh",
            sandbox: "allow-scripts allow-same-origin", 
        });

        // ✨ FIX 1: Inject CSS into the EPUB iframe to prevent text selection
        rendition.themes.default({
            'body': {
                'scrollbar-width': 'none',
                '-ms-overflow-style': 'none',
                /* --- Anti-Copy CSS --- */
                '-webkit-user-select': 'none',
                '-moz-user-select': 'none',
                '-ms-user-select': 'none',
                'user-select': 'none'
            },
            'body::-webkit-scrollbar': {
                'display': 'none'
            }
        });

        // ✨ FIX 2: Inject JavaScript into the EPUB iframe to block Right-Click and Copy
        rendition.hooks.content.register((contents) => {
            const doc = contents.document;
            if (doc) {
                // Block Right Click
                doc.addEventListener('contextmenu', (e) => e.preventDefault());
                // Block Keyboard Copy (Ctrl+C / Cmd+C)
                doc.addEventListener('copy', (e) => e.preventDefault());
                // Block dragging text to copy it
                doc.addEventListener('dragstart', (e) => e.preventDefault());
            }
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
 * The main Blog Reader page component.
 */
function BlogReader() { 
    const searchParams = useSearchParams();

    // Read data from the URL 
    const blogUrl = searchParams.get('url'); 
    const postId = searchParams.get('bookId'); 
    const coverUrl = searchParams.get('cover');
    const title = searchParams.get('title');
    const author = searchParams.get('author');
    const backUrl = searchParams.get('backUrl');

    // --- State for Modals ---
    const [isCoverModalOpen, setIsCoverModalOpen] = useState(false);
    const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);

    // --- Hook for Stats ---
    const postTitle = title || "this blog post";
    const { stats, userHasLiked, incrementView, submitFeedback, updateLikeStatus } = useBlogStats(postId); 

    // --- Increment View Count on Load ---
    useEffect(() => {
        if (postId) {
            incrementView();
        }
    }, [postId, incrementView]); 

    // --- Handle Feedback Submission ---
    const handleFeedbackSubmit = (feedbackData) => {
        updateLikeStatus(feedbackData.isLiked);
        submitFeedback({ rating: feedbackData.rating, review: feedbackData.review }); 
        setIsFeedbackModalOpen(false);
    };

    if (!blogUrl) {
        return <div className="p-4 text-center text-red-500 text-lg">Error: No Blog URL provided.</div>;
    }

    return (
        // ✨ FIX 3: Added select-none, onContextMenu, and onCopy to the main React wrapper 
        // to protect the title, author name, and outer UI elements.
        <div 
            className="w-full select-none"
            onContextMenu={(e) => e.preventDefault()} 
            onCopy={(e) => e.preventDefault()}
        >
            <IconMenu />
            
            {/* Blog Post Details Header */}
            {coverUrl && title && author && (
                <div className="max-w-4xl mx-auto p-6 bg-gray-50 border-b">
                    <div className="flex flex-col md:flex-row items-center gap-6">
                        <img
                            src={coverUrl}
                            alt={title}
                            className="w-32 h-auto object-cover rounded-md shadow-lg cursor-pointer transition-transform duration-200 hover:scale-105"
                            onClick={() => setIsCoverModalOpen(true)}
                        />
                        <div className="flex-grow">
                            <h1 className="text-3xl font-bold text-gray-800">{title}</h1>
                            <h2 className="text-xl text-gray-600 mt-1">{author}</h2>
                            
                            {/* --- Stats Display --- */}
                            <div className="flex items-center gap-4 text-gray-600 mt-4">
                                <span title="Views">
                                    <i className="fas fa-eye mr-1"></i> {stats.views || 0}
                                </span>
                                <span title="Likes">
                                    <i className="fas fa-heart text-red-500 mr-1"></i> {stats.likes || 0}
                                </span>
                                <span title="Reviews">
                                    <i className="fas fa-comment mr-1"></i> {stats.reviewCount || 0}
                                </span>
                            </div>

                            {/* --- Action Buttons --- */}
                            <div className="flex items-center gap-4 mt-4">
                                <button 
                                    onClick={() => setIsFeedbackModalOpen(true)}
                                    className="bg-blue-600 text-white font-semibold py-2 px-5 rounded-lg hover:bg-blue-700 transition-all shadow-sm"
                                >
                                    <i className="fas fa-star mr-2"></i>
                                    Leave a Review
                                </button>
                                
                                {postId && (
                                    <Link 
                                        href={backUrl || `/blogs/${postId}`} 
                                        className="bg-gray-200 text-gray-800 font-semibold py-2 px-5 rounded-lg hover:bg-gray-300 transition-all"
                                    >
                                        <i className="fas fa-arrow-left mr-2"></i>
                                        Go Back
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* The Viewer */}
            <div className="w-full max-w-5xl mx-auto mt-4">
                <SimpleEpubViewer url={blogUrl} />
            </div>

            {/* --- Render Modals --- */}
            {isCoverModalOpen && (
                <CoverModal
                    src={coverUrl}
                    alt={title}
                    onClose={() => setIsCoverModalOpen(false)}
                />
            )}
            
            {isFeedbackModalOpen && (
                <FeedbackModal 
                    bookTitle={postTitle} 
                    userHasAlreadyLiked={userHasLiked}
                    onSubmit={handleFeedbackSubmit}
                    onClose={() => setIsFeedbackModalOpen(false)}
                />
            )}

        </div>
    );
}

/**
 * <Suspense> Wrapper
 */
export default function BlogReaderPage() { 
    return (
        <Suspense fallback={
            <div className="flex justify-center items-center h-screen">
                <div className="w-16 h-16 border-4 border-t-transparent border-blue-500 rounded-full animate-spin"></div>
                <span className="ml-4 text-lg">Loading Blog Post...</span>
            </div>
        }>
            <BlogReader />
        </Suspense>
    );
}

/**
 * Cover Image Modal
 */
function CoverModal({ src, alt, onClose }) {
    return (
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            onClick={onClose}
        >
            <button
                className="absolute top-4 right-6 text-white text-4xl font-light hover:text-gray-300"
                onClick={onClose}
                aria-label="Close"
            >
                &times;
            </button>
            <img
                src={src}
                alt={alt}
                className="max-w-full max-h-full h-auto w-auto object-contain rounded-lg"
                onClick={(e) => e.stopPropagation()}
            />
        </div>
    );
}