"use client";

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
import { db } from '../../firebase/config'; // Adjust this path to your Firebase config
import { doc, getDoc, updateDoc, setDoc, serverTimestamp, increment } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext'; // Adjust this path to your Auth context

export default function EpubReader({ epubUrl, bookId }) {
    const { user } = useAuth();
    const router = useRouter();
    const viewerRef = useRef(null);
    const bookRef = useRef(null);
    const renditionRef = useRef(null);
    
    // --- STATE MANAGEMENT ---
    const [isLoading, setIsLoading] = useState(true);
    const [isScriptLoaded, setScriptLoaded] = useState(false);
    const [bookTitle, setBookTitle] = useState('Loading...');
    const [chapterTitle, setChapterTitle] = useState('');
    const [progressLabel, setProgressLabel] = useState('0%');
    const [toc, setToc] = useState([]);
    const [bookmarks, setBookmarks] = useState([]);
    
    // UI Visibility State
    const [isUiVisible, setUiVisible] = useState(true);
    const [isTocVisible, setTocVisible] = useState(false);
    const [isBookmarksVisible, setBookmarksVisible] = useState(false);
    const [isSettingsVisible, setSettingsVisible] = useState(false);
    
    // Settings State
    const [fontSize, setFontSize] = useState(16);
    const [theme, setTheme] = useState('light');
    
    // End of Book Modal State
    const [isModalVisible, setModalVisible] = useState(false);
    const [modalStats, setModalStats] = useState({ viewCount: 0, likeCount: 0, unlikeCount: 0 });
    const [modalRating, setModalRating] = useState(0);
    const [modalReviewText, setModalReviewText] = useState('');
    const [modalAlert, setModalAlert] = useState('');
    
    // --- EFFECTS ---

    // Initialize the EPUB reader
    useEffect(() => {
        if (!isScriptLoaded || !epubUrl || !viewerRef.current) return;

        const book = window.ePub(epubUrl);
        bookRef.current = book;

        const rendition = book.renderTo(viewerRef.current, {
            width: "100%",
            height: "100%",
            flow: "paginated",
            manager: "default"
        });
        renditionRef.current = rendition;
        rendition.display();

        book.ready.then(async () => {
            await book.locations.generate(1650);
            
            // Load Metadata & TOC
            const meta = await book.loaded.metadata;
            setBookTitle(meta.title || "Untitled Book");
            const tocItems = book.navigation.toc.map(item => ({...item, label: item.label.trim()}));
            setToc(tocItems);

            // Load saved state
            const savedLocation = localStorage.getItem(`${book.key()}-location`);
            if (savedLocation) rendition.display(savedLocation);
            
            loadSettings(book.key(), rendition);
            loadBookmarks(book.key());
            
            setIsLoading(false);
            if (bookId) updateDoc(doc(db, 'epub_library', bookId), { viewCount: increment(1) });

        }).catch(err => {
            console.error("Error processing book:", err);
            setIsLoading(false);
        });

        let hasShownEndModal = false;
        rendition.on('relocated', location => {
            localStorage.setItem(book.key() + '-location', location.start.cfi);
            
            // Update progress and chapter
            const percent = book.locations.percentageFromCfi(location.start.cfi);
            const currentPage = book.locations.locationFromCfi(location.start.cfi);
            setProgressLabel(`Location ${currentPage} of ${book.locations.length()} (${Math.round(percent * 100)}%)`);
            
            const currentChapterItem = book.navigation.get(location.start.href);
            setChapterTitle(currentChapterItem ? currentChapterItem.label.trim() : '');
            
            if (location.atEnd && !hasShownEndModal && bookId) {
                hasShownEndModal = true;
                showEndOfBookModal();
            }
        });
        
        return () => book?.destroy();
    }, [isScriptLoaded, epubUrl, bookId]);
    
    // Auto-hide UI controls
    useEffect(() => {
        let timer;
        if (isUiVisible) {
            timer = setTimeout(() => {
                setUiVisible(false);
                hideAllPanels();
            }, 8000);
        }
        return () => clearTimeout(timer);
    }, [isUiVisible]);

    // Apply theme class to body
    useEffect(() => {
        document.body.className = `theme-${theme}`;
        return () => { document.body.className = ''; };
    }, [theme]);

    // --- UI & PANEL CONTROLS ---

    const hideAllPanels = () => {
        setTocVisible(false);
        setBookmarksVisible(false);
        setSettingsVisible(false);
    };

    const toggleUi = () => {
        if (isTocVisible || isBookmarksVisible || isSettingsVisible) {
            hideAllPanels();
        } else {
            setUiVisible(prev => !prev);
        }
    };
    
    // --- SETTINGS ---

    const loadSettings = (key, rendition) => {
        const savedFontSize = parseInt(localStorage.getItem(`${key}-fontSize`) || '16', 10);
        const savedTheme = localStorage.getItem(`${key}-theme`) || 'light';
        setFontSize(savedFontSize);
        setTheme(savedTheme);
        rendition.themes.fontSize(`${savedFontSize}px`);
    };
    
    const changeFontSize = (increase) => {
        const newSize = Math.max(12, Math.min(fontSize + (increase ? 2 : -2), 40));
        setFontSize(newSize);
        renditionRef.current?.themes.fontSize(`${newSize}px`);
        localStorage.setItem(`${bookRef.current.key()}-fontSize`, newSize);
    };

    const changeTheme = (newTheme) => {
        const themes = {
            light: { bg: '#FFFFFF', text: '#000000' },
            sepia: { bg: '#FBF0D9', text: '#5B4636' },
            dark: { bg: '#121212', text: '#E2E2E2' },
        };
        setTheme(newTheme);
        renditionRef.current?.themes.override('color', themes[newTheme].text, true);
        renditionRef.current?.themes.override('background-color', themes[newTheme].bg, true);
        localStorage.setItem(`${bookRef.current.key()}-theme`, newTheme);
    };

    // --- BOOKMARKS ---
    
    const loadBookmarks = (key) => {
        const saved = JSON.parse(localStorage.getItem(`epub-bookmarks-${key}`) || '[]');
        setBookmarks(saved);
    };

    const saveBookmarks = (updatedBookmarks) => {
        localStorage.setItem(`epub-bookmarks-${bookRef.current.key()}`, JSON.stringify(updatedBookmarks));
    };
    
    const toggleBookmark = async () => {
        const cfi = renditionRef.current.currentLocation().start.cfi;
        const isCurrentlyBookmarked = bookmarks.some(b => b.cfi === cfi);
        let updatedBookmarks;

        if (isCurrentlyBookmarked) {
            updatedBookmarks = bookmarks.filter(b => b.cfi !== cfi);
        } else {
            const chapter = bookRef.current.navigation.get(renditionRef.current.currentLocation().start.href);
            const chapterLabel = (chapter && chapter.label) ? chapter.label.trim() : "Unknown Chapter";
            let text = "Chapter Start";
            try {
                const range = await renditionRef.current.getRange(cfi);
                if (range && range.toString) text = range.toString().trim().slice(0, 100) + '...';
            } catch (e) { console.warn("Could not get excerpt for bookmark:", e); }
            
            const newBookmark = { cfi, text, chapter: chapterLabel, createdAt: new Date().toISOString() };
            updatedBookmarks = [...bookmarks, newBookmark].sort((a, b) => 
                bookRef.current.locations.compare(a.cfi, b.cfi)
            );
        }
        setBookmarks(updatedBookmarks);
        saveBookmarks(updatedBookmarks);
    };
    
    // --- END-OF-BOOK MODAL ---

    const showEndOfBookModal = async () => {
        try {
            const bookDoc = await getDoc(doc(db, 'epub_library', bookId));
            if (bookDoc.exists()) {
                const data = bookDoc.data();
                setModalStats({
                    viewCount: data.viewCount || 0,
                    likeCount: data.likeCount || 0,
                    unlikeCount: data.unlikeCount || 0
                });
            }
        } catch (error) { console.error("Failed to get book stats:", error); }
        setModalVisible(true);
    };
    
    const handleAnonymousLike = async (isLike) => {
        const fieldToUpdate = isLike ? 'likeCount' : 'unlikeCount';
        await updateDoc(doc(db, 'epub_library', bookId), { [fieldToUpdate]: increment(1) });
        setModalAlert('Thank you for your feedback!');
        setTimeout(() => setModalVisible(false), 2000);
    };

    const handleReviewSubmit = async () => {
        if (!user) return setModalAlert('Please log in to submit a review.');
        if (modalRating === 0) return setModalAlert('Please select a star rating.');
        setModalAlert('');

        try {
            const reviewRef = doc(db, 'books', bookId, 'reviews', user.uid);
            await setDoc(reviewRef, {
                displayName: user.displayName || user.email,
                rating: modalRating,
                review: modalReviewText,
                createdAt: serverTimestamp()
            });
            setModalAlert('Review submitted successfully!');
            setTimeout(() => setModalVisible(false), 2000);
        } catch (error) {
            console.error("Error submitting review:", error);
            setModalAlert('Failed to submit review. Please try again.');
        }
    };
    
    // --- RENDER LOGIC HELPERS ---
    const isCurrentPageBookmarked = () => {
        if (!renditionRef.current?.currentLocation()) return false;
        const cfi = renditionRef.current.currentLocation().start.cfi;
        return bookmarks.some(b => b.cfi === cfi);
    };
    
    const getChapterForBookmark = (cfi) => {
         // This is a simplified lookup. For perfect accuracy, you might need a more complex CFI parsing logic.
        const bookmark = bookmarks.find(b => b.cfi === cfi);
        return bookmark ? bookmark.chapter : "Unknown";
    }

    const bookmarksByChapter = bookmarks.reduce((acc, bookmark) => {
        const chapter = bookmark.chapter || "Unknown Chapter";
        if (!acc[chapter]) acc[chapter] = [];
        acc[chapter].push(bookmark);
        return acc;
    }, {});


    // --- RENDER ---
    return (
        <>
            <Script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js" strategy="afterInteractive"/>
            <Script src="https://cdn.jsdelivr.net/npm/epubjs/dist/epub.min.js" onLoad={() => setScriptLoaded(true)} strategy="afterInteractive"/>

            <style jsx global>{`
                /* All CSS from reader-style.css goes here */
                :root { --theme-bg-light: #fdfaf5; --theme-text-light: #121212; --theme-bg-sepia: #fbf0d9; --theme-text-sepia: #5b4636; --theme-bg-dark: #121212; --theme-text-dark: #e1e1e1; --control-bg: rgba(40, 40, 40, 0.9); --control-text: #ffffff; }
                html, body { margin: 0; padding: 0; height: 100%; width: 100%; overflow: hidden; font-family: sans-serif; -webkit-user-select: none; user-select: none; }
                body.theme-light { background-color: var(--theme-bg-light); color: var(--theme-text-light); }
                body.theme-sepia { background-color: var(--theme-bg-sepia); color: var(--theme-text-sepia); }
                body.theme-dark { background-color: var(--theme-bg-dark); color: var(--theme-text-dark); }
                #viewer { height: 100%; width: 100%; }
                #loader { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); z-index: 100; text-align: center; color: #888; }
                .spinner { border: 4px solid rgba(0, 0, 0, 0.1); width: 36px; height: 36px; border-radius: 50%; border-left-color: #555; animation: spin 1s ease infinite; margin: 0 auto 10px; }
                @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
                .control-bar { position: fixed; left: 0; width: 100%; background-color: var(--control-bg); color: var(--control-text); display: flex; align-items: center; padding: 10px 15px; box-sizing: border-box; z-index: 50; opacity: 0; transition: opacity 0.3s ease, transform 0.3s ease; pointer-events: none; }
                .control-bar.visible { opacity: 1; pointer-events: auto; }
                #top-bar { top: 0; transform: translateY(-100%); justify-content: space-between; }
                #bottom-bar { bottom: 0; transform: translateY(100%); justify-content: center; flex-direction: column; }
                #top-bar.visible, #bottom-bar.visible { transform: translateY(0); }
                .control-bar button { background: none; border: none; color: var(--control-text); font-size: 1.5em; cursor: pointer; padding: 10px; }
                .title-container { flex-grow: 1; text-align: center; }
                #book-title { font-size: 1em; font-weight: bold; }
                #chapter-title { font-size: 0.8em; opacity: 0.8; }
                #progress-container { width: 100%; text-align: center; font-size: 0.9em; margin-bottom: 5px; }
                .side-panel, #settings-panel { position: fixed; background-color: var(--control-bg); z-index: 60; transition: transform 0.3s ease; }
                #settings-panel { bottom: 0; left: 0; width: 100%; color: var(--control-text); padding: 20px; box-sizing: border-box; transform: translateY(100%); }
                #settings-panel.visible { transform: translateY(0); }
                .side-panel { top: 0; width: 85%; max-width: 320px; height: 100%; overflow-y: auto; background-color: #f0f0f0; color: #121212; }
                #toc-panel { left: 0; transform: translateX(-100%); }
                #bookmarks-panel { right: 0; transform: translateX(100%); }
                #toc-panel.visible, #bookmarks-panel.visible { transform: translateX(0); }
                .side-panel h2 { padding: 15px 20px; background-color: #e0e0e0; margin: 0; }
                .side-panel ul { list-style: none; padding: 0; margin: 0; }
                #toc-list li a { display: block; padding: 15px 20px; text-decoration: none; color: #333; border-bottom: 1px solid #ddd; }
                #bookmarks-list li { padding: 10px 20px; border-bottom: 1px solid #ddd; cursor: pointer; display: flex; justify-content: space-between; align-items: center; }
                .bookmark-chapter-header { font-weight: bold; background-color: #e0e0e0; padding: 8px 12px; }
                #bookmark-btn.bookmarked { color: #1e90ff; }
                /* Modal Styles */
                .modal-overlay { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.6); display: flex; align-items: center; justify-content: center; z-index: 1000; }
                .modal-content { background: white; padding: 25px 30px; border-radius: 12px; width: 90%; max-width: 500px; text-align: center; color: #333; }
                .book-stats { display: flex; justify-content: center; gap: 20px; margin: 15px 0; }
                .star-rating-input { cursor: pointer; color: #ced4da; font-size: 2rem; }
                .star-rating-input .fas.rated, .star-rating-input .fas:hover { color: #f39c12; }
            `}</style>
            
            {isLoading && (
                <div id="loader"><div className="spinner"></div><p>Loading Book...</p></div>
            )}
            
            <div id="viewer" ref={viewerRef} onClick={toggleUi}></div>

            {/* --- UI Controls --- */}
            <div id="top-bar" className={`control-bar ${isUiVisible ? 'visible' : ''}`}>
                <button onClick={() => router.back()} title="Back"><i className="fas fa-arrow-left"></i></button>
                <button onClick={() => { hideAllPanels(); setTocVisible(true); }} title="Contents"><i className="fas fa-list-ul"></i></button>
                <div className="title-container">
                    <span id="book-title">{bookTitle}</span>
                    <span id="chapter-title">{chapterTitle}</span>
                </div>
                <button id="bookmark-btn" onClick={toggleBookmark} className={isCurrentPageBookmarked() ? 'bookmarked' : ''} title="Bookmark"><i className={`fa${isCurrentPageBookmarked() ? 's' : 'r'} fa-bookmark`}></i></button>
                <button onClick={() => { hideAllPanels(); setBookmarksVisible(true); }} title="Bookmarks"><i className="fas fa-book-bookmark"></i></button>
            </div>

            <div id="bottom-bar" className={`control-bar ${isUiVisible ? 'visible' : ''}`}>
                <div id="progress-container"><span id="progress-label">{progressLabel}</span></div>
                <button onClick={() => { hideAllPanels(); setSettingsVisible(true); }} title="Settings"><i className="fas fa-cog"></i></button>
            </div>
            
            {/* --- Panels --- */}
            <div id="settings-panel" className={isSettingsVisible ? 'visible' : ''}>
                <div><button onClick={() => changeFontSize(false)}>A-</button> {fontSize}px <button onClick={() => changeFontSize(true)}>A+</button></div>
                <div>{['light', 'sepia', 'dark'].map(t => <button key={t} onClick={() => changeTheme(t)}>{t.charAt(0).toUpperCase() + t.slice(1)}</button>)}</div>
            </div>

            <div id="toc-panel" className={`side-panel ${isTocVisible ? 'visible' : ''}`}>
                <h2>Contents</h2>
                <ul id="toc-list">
                    {toc.map(item => (<li key={item.id}><a href={item.href} onClick={e => { e.preventDefault(); renditionRef.current?.display(item.href); setTocVisible(false); }}>{item.label}</a></li>))}
                </ul>
            </div>

            <div id="bookmarks-panel" className={`side-panel ${isBookmarksVisible ? 'visible' : ''}`}>
                <h2>Bookmarks</h2>
                <ul id="bookmarks-list">
                    {bookmarks.length > 0 ? Object.entries(bookmarksByChapter).map(([chapter, chapterBookmarks], index) => (
                        <div key={chapter + index}>
                            <li className="bookmark-chapter-header">{chapter}</li>
                            {chapterBookmarks.map((b, bIndex) => (
                                <li key={b.cfi} onClick={() => { renditionRef.current?.display(b.cfi); setBookmarksVisible(false); }}>
                                    <div>
                                        <span>Bookmark {bIndex + 1}</span>
                                        <small>{b.text}</small>
                                    </div>
                                    <button onClick={e => { e.stopPropagation(); toggleBookmark(); }}>&times;</button>
                                </li>
                            ))}
                        </div>
                    )) : <li>No bookmarks yet.</li>}
                </ul>
            </div>

            {/* --- End of Book Modal --- */}
            {isModalVisible && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h2>You finished the book!</h2>
                        <div className="book-stats">
                            <span><i className="fas fa-eye"></i> {modalStats.viewCount}</span>
                            <span><i className="fas fa-thumbs-up"></i> {modalStats.likeCount}</span>
                        </div>
                        <hr/>
                        {modalAlert && <p>{modalAlert}</p>}
                        
                        {user ? (
                            <div>
                                <h5>Leave a review</h5>
                                <div className="star-rating-input">
                                    {[1, 2, 3, 4, 5].map(star => <i key={star} className={`fas fa-star ${modalRating >= star ? 'rated' : ''}`} onClick={() => setModalRating(star)}></i>)}
                                </div>
                                <textarea value={modalReviewText} onChange={e => setModalReviewText(e.target.value)} rows="3" style={{width: '100%', marginTop: '10px'}}/>
                                <button onClick={handleReviewSubmit} style={{marginTop: '10px'}}>Submit</button>
                            </div>
                        ) : (
                            <div>
                                <h5>Enjoy the book?</h5>
                                <button onClick={() => handleAnonymousLike(true)}><i className="fas fa-thumbs-up"></i> Like</button>
                                <button onClick={() => handleAnonymousLike(false)}><i className="fas fa-thumbs-down"></i> Unlike</button>
                            </div>
                        )}
                         <button onClick={() => setModalVisible(false)} style={{marginTop: '20px'}}>Close</button>
                    </div>
                </div>
            )}
        </>
    );
}