// File: app/epub-reader/reader.js (Fully Featured & Stable)

"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import ePub from 'epubjs';

// ====================================================================
//  1. CORE HOOK: Manages all epub.js logic and state changes
// ====================================================================
const useEpubLogic = (epubUrl, viewerRef) => {
    const bookRef = useRef(null);
    const renditionRef = useRef(null);
    const hideTimerRef = useRef(null);
    const touchHandlersRef = useRef(null);

    const [bookState, setBookState] = useState({
        isBookReady: false,
        isLocationsReady: false,
        bookTitle: "Loading Book...",
        currentChapter: '',
        toc: [],
        isUiVisible: true,
        isTocVisible: false,
        isBookmarksVisible: false,
        isSettingsVisible: false,
        currentCfi: null,
    });

    const getBookId = (url) => url ? url.split('/').pop().replace('.epub', '') : '';
    const bookId = getBookId(epubUrl);
    const locationKey = `epub-location-${bookId}`;
    const settingsKey = `epub-settings-${bookId}`;
    const bookmarksKey = `epub-bookmarks-${bookId}`;
    
    const [settings, setSettings] = useState(() => {
        if (typeof window === 'undefined') return { fontSize: 16, theme: 'light' };
        try {
            const saved = localStorage.getItem(settingsKey);
            return saved ? JSON.parse(saved) : { fontSize: 16, theme: 'light' };
        } catch { return { fontSize: 16, theme: 'light' }; }
    });

    const [bookmarks, setBookmarks] = useState(() => {
        if (typeof window === 'undefined') return [];
        try {
            const saved = localStorage.getItem(bookmarksKey);
            return saved ? JSON.parse(saved) : [];
        } catch { return []; }
    });
    
    const [isBookmarked, setIsBookmarked] = useState(false);
    
    const applyThemeAndFont = useCallback((renditionInstance, theme, fontSize) => {
        if (!renditionInstance) return;
        const themes = {
            light: { bg: '#fdfaf5', text: '#121212' },
            sepia: { bg: '#fbf0d9', text: '#5b4636' },
            dark: { bg: '#121212', text: '#e1e1e1' }
        };
        const selectedTheme = themes[theme] || themes.light;
        renditionInstance.themes.override('color', selectedTheme.text);
        renditionInstance.themes.override('background-color', selectedTheme.bg);
        renditionInstance.themes.fontSize(`${fontSize}px`);
        document.body.className = `font-sans theme-${theme}`;
    }, []);

    // Effect for book initialization (runs once per epubUrl)
    useEffect(() => {
        if (!epubUrl || !viewerRef.current) return;

        const book = ePub(epubUrl);
        bookRef.current = book;
        
        const rendition = book.renderTo(viewerRef.current, {
            flow: "paginated",
            width: "100%",
            height: "100%",
            sandbox: "allow-scripts allow-same-origin",
        });
        renditionRef.current = rendition;

        book.ready.then(() => {
            applyThemeAndFont(rendition, settings.theme, settings.fontSize);
            setBookState(prev => ({
                ...prev,
                isBookReady: true,
                bookTitle: book.packaging.metadata.title,
                toc: book.navigation.toc
            }));
            return book.locations.generate(1650);
        }).then(() => {
            setBookState(prev => ({ ...prev, isLocationsReady: true }));
            const lastLocation = localStorage.getItem(locationKey);
            rendition.display(lastLocation || undefined).catch(() => rendition.display());
        }).catch(error => {
            console.error("Error loading EPUB:", error);
            setBookState(prev => ({...prev, bookTitle: "Error Loading Book"}));
        });

        return () => {
            if (book) book.destroy();
            if (rendition) rendition.destroy();
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [epubUrl, viewerRef]);
    
    // Effect to apply theme changes when settings are updated
    useEffect(() => {
        if (renditionRef.current && bookState.isBookReady) {
            applyThemeAndFont(renditionRef.current, settings.theme, settings.fontSize);
        }
    }, [settings, bookState.isBookReady, applyThemeAndFont]);

    // Effect to check bookmark status when location or bookmarks change
    useEffect(() => {
        if (bookState.currentCfi) {
            setIsBookmarked(bookmarks.some(b => b.cfi === bookState.currentCfi));
        }
    }, [bookmarks, bookState.currentCfi]);

    // Memoize the location change handler to prevent re-creating it on every render
    const handleLocationChanged = useCallback((location) => {
        const book = bookRef.current;
        if (!location?.start?.cfi || !book) return;

        const cfi = location.start.cfi;
        localStorage.setItem(locationKey, cfi);

        const chapter = book.navigation.get(location.start.href);
        const newCurrentChapter = chapter ? chapter.label.trim() : '';
        
        setBookState(prev => {
            return {
                ...prev,
                currentChapter: newCurrentChapter,
                currentCfi: cfi,
            };
        });
    }, [locationKey]);


    // Effect for event listeners (location change, interactions)
    useEffect(() => {
        const rendition = renditionRef.current;
        if (!rendition) return;

        const setupContentListeners = (contents) => {
            const doc = contents.document;
            let startX = 0, startY = 0, lastTap = 0;
            const DOUBLE_TAP_THRESHOLD = 300;
            const SWIPE_THRESHOLD = 50;
            const TOUCH_MOVE_SENSITIVITY = 15;

            const handleTouchStart = (e) => {
                if (e.touches.length === 1) {
                    startX = e.touches[0].clientX;
                    startY = e.touches[0].clientY;
                }
            };
            
            const handleTouchEnd = (e) => {
                if (e.changedTouches.length !== 1) return;
                const endX = e.changedTouches[0].clientX;
                const endY = e.changedTouches[0].clientY;
                const diffX = startX - endX;
                const diffY = Math.abs(startY - endY);

                if (Math.abs(diffX) > SWIPE_THRESHOLD && diffY < TOUCH_MOVE_SENSITIVITY * 2) {
                    if (diffX > 0) rendition.next(); else rendition.prev();
                } else if (Math.abs(diffX) < TOUCH_MOVE_SENSITIVITY && diffY < TOUCH_MOVE_SENSITIVITY) {
                    const currentTime = new Date().getTime();
                    if (currentTime - lastTap < DOUBLE_TAP_THRESHOLD) {
                        setBookState(prev => ({...prev, isUiVisible: !prev.isUiVisible}));
                        lastTap = 0;
                    } else {
                        lastTap = currentTime;
                    }
                }
            };

            const handleDoubleClick = () => setBookState(prev => ({...prev, isUiVisible: !prev.isUiVisible}));

            doc.addEventListener('touchstart', handleTouchStart, { passive: true });
            doc.addEventListener('touchend', handleTouchEnd);
            doc.addEventListener('dblclick', handleDoubleClick);
            
            return {
                target: doc,
                start: handleTouchStart,
                end: handleTouchEnd,
                dblclick: handleDoubleClick,
            };
        };

        rendition.on("locationChanged", handleLocationChanged);
        rendition.hooks.content.register((contents) => {
            if (touchHandlersRef.current) {
                const { target, start, end, dblclick } = touchHandlersRef.current;
                target.removeEventListener('touchstart', start);
                target.removeEventListener('touchend', end);
                target.removeEventListener('dblclick', dblclick);
            }
            touchHandlersRef.current = setupContentListeners(contents);
        });

        const handleGlobalKeyDown = (e) => {
            if (e.key === 'ArrowLeft') rendition.prev();
            if (e.key === 'ArrowRight') rendition.next();
        };
        window.addEventListener('keydown', handleGlobalKeyDown);

        return () => {
            rendition.off("locationChanged", handleLocationChanged);
            if (touchHandlersRef.current) {
                 const { target, start, end, dblclick } = touchHandlersRef.current;
                target.removeEventListener('touchstart', start);
                target.removeEventListener('touchend', end);
                target.removeEventListener('dblclick', dblclick);
            }
            window.removeEventListener('keydown', handleGlobalKeyDown);
        };
    }, [handleLocationChanged]);
    
    const resetHideTimer = useCallback(() => {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = setTimeout(() => {
            setBookState(prev => ({
                ...prev,
                isUiVisible: false,
                isTocVisible: false,
                isBookmarksVisible: false,
                isSettingsVisible: false,
            }));
        }, 8000);
    }, []);

    useEffect(() => {
        if (bookState.isUiVisible) resetHideTimer();
        else clearTimeout(hideTimerRef.current);
        return () => clearTimeout(hideTimerRef.current);
    }, [bookState.isUiVisible, resetHideTimer]);
    
    const handleSettingsChange = (newSettings) => {
        const updatedSettings = { ...settings, ...newSettings };
        setSettings(updatedSettings);
        localStorage.setItem(settingsKey, JSON.stringify(updatedSettings));
    };

    const toggleBookmark = async () => {
        const rendition = renditionRef.current;
        const book = bookRef.current;
        if (!rendition || !book) return;

        const cfi = rendition.currentLocation().start.cfi;
        let newBookmarks;
        if (isBookmarked) {
            newBookmarks = bookmarks.filter(b => b.cfi !== cfi);
        } else {
            const chapter = book.navigation.get(rendition.currentLocation().start.href);
            let text = 'Bookmark';
            try {
                text = (await rendition.getRange(cfi))?.toString().trim().slice(0, 100) + '...';
            } catch (e) { console.warn("Could not get text for bookmark", e); }
            const newBookmark = {
                cfi, text,
                chapter: chapter ? chapter.label.trim() : "Unknown Chapter",
                createdAt: new Date().toISOString()
            };
            newBookmarks = [...bookmarks, newBookmark].sort((a, b) => 
                book.locations?.compare ? book.locations.compare(a.cfi, b.cfi) : 0
            );
        }
        setBookmarks(newBookmarks);
        localStorage.setItem(bookmarksKey, JSON.stringify(newBookmarks));
        setIsBookmarked(!isBookmarked); // Immediately update the UI state
    };

    const handleBookmarkDelete = (cfi) => {
        const newBookmarks = bookmarks.filter(b => b.cfi !== cfi);
        setBookmarks(newBookmarks);
        localStorage.setItem(bookmarksKey, JSON.stringify(newBookmarks));
    };
    
    const navigationActions = {
        next: () => renditionRef.current?.next(),
        prev: () => renditionRef.current?.prev(),
        display: (target) => renditionRef.current?.display(target),
    };

    return {
        bookState,
        setBookState,
        bookmarks,
        settings,
        isBookmarked,
        actions: {
            handleSettingsChange,
            toggleBookmark,
            handleBookmarkDelete,
            ...navigationActions,
            resetHideTimer
        }
    };
};


// ====================================================================
//  2. READER COMPONENT: The main UI controller
// ====================================================================
function ReaderComponent() {
    const searchParams = useSearchParams();
    const epubUrl = searchParams.get('url');
    const viewerRef = useRef(null);

    const { 
        bookState, setBookState, bookmarks, settings, isBookmarked, actions 
    } = useEpubLogic(epubUrl, viewerRef);

    if (!epubUrl) {
        return <div className="h-screen w-screen flex justify-center items-center font-sans text-lg">Error: No EPUB URL provided.</div>;
    }

    return (
        <div className="h-screen w-screen relative font-sans" onContextMenu={(e) => e.preventDefault()}>
            <Viewer ref={viewerRef} />
            <EpubUI
                bookState={bookState}
                bookmarks={bookmarks}
                settings={settings}
                isCurrentPageBookmarked={isBookmarked}
                onTocClick={() => { setBookState(p => ({...p, isTocVisible: !p.isTocVisible, isBookmarksVisible: false, isSettingsVisible: false})); actions.resetHideTimer(); }}
                onBookmarksClick={() => { setBookState(p => ({...p, isBookmarksVisible: !p.isBookmarksVisible, isTocVisible: false, isSettingsVisible: false})); actions.resetHideTimer(); }}
                onSettingsClick={() => { setBookState(p => ({...p, isSettingsVisible: !p.isSettingsVisible, isTocVisible: false, isBookmarksVisible: false})); actions.resetHideTimer(); }}
                onClosePanels={() => { setBookState(p => ({...p, isTocVisible: false, isBookmarksVisible: false, isSettingsVisible: false})); }}
                onChapterSelect={(href) => { actions.display(href); setBookState(p => ({...p, isTocVisible: false})); }}
                onBookmarkSelect={(cfi) => { actions.display(cfi); setBookState(p => ({...p, isBookmarksVisible: false})); }}
                onBookmarkDelete={actions.handleBookmarkDelete}
                onToggleBookmark={actions.toggleBookmark}
                onSettingsChange={actions.handleSettingsChange}
                onNext={actions.next}
                onPrev={actions.prev}
            />
        </div>
    );
}

// ====================================================================
//  3. VIEWER COMPONENT
// ====================================================================
const Viewer = React.forwardRef((props, ref) => (
    <div ref={ref} id="viewer" className="h-screen w-full" />
));
Viewer.displayName = "Viewer";

// ====================================================================
//  4. UI COMPONENT WRAPPER
// ====================================================================
const EpubUI = ({
    bookState, bookmarks, settings, isCurrentPageBookmarked,
    onTocClick, onBookmarksClick, onSettingsClick, onClosePanels,
    onChapterSelect, onBookmarkSelect, onBookmarkDelete, onToggleBookmark,
    onSettingsChange, onNext, onPrev
}) => {
    const { isUiVisible, isTocVisible, isBookmarksVisible, isSettingsVisible } = bookState;
    
    const toggleFullScreen = () => {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(err => console.error(err));
        else if (document.exitFullscreen) document.exitFullscreen();
    };

    return (
        <>
            <div className={`transition-opacity duration-300 ${isUiVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
                <TopBar
                    title={bookState.bookTitle} chapter={bookState.currentChapter} isBookmarked={isCurrentPageBookmarked}
                    onTocClick={onTocClick} onBookmarksListClick={onBookmarksClick} onBookmarkClick={onToggleBookmark}
                />
                <BottomBar
                    onNext={onNext} onPrev={onPrev}
                    onSettingsClick={onSettingsClick} onFullscreenClick={toggleFullScreen}
                />
            </div>
            <TocPanel
                toc={bookState.toc} currentChapterLabel={bookState.currentChapter} isVisible={isTocVisible} onClose={onClosePanels}
                bookmarkedChapters={new Set(bookmarks.map(b => b.chapter))} onChapterClick={onChapterSelect}
            />
            <BookmarksPanel
                bookmarks={bookmarks} isVisible={isBookmarksVisible} onClose={onClosePanels}
                onBookmarkClick={onBookmarkSelect} onBookmarkDelete={onBookmarkDelete}
            />
            <SidePanelOverlay isVisible={isSettingsVisible} onClose={onClosePanels}>
                <SettingsPanel
                    isVisible={isSettingsVisible} currentFontSize={settings.fontSize} currentTheme={settings.theme}
                    onFontSizeChange={(increase) => onSettingsChange({ fontSize: Math.max(12, Math.min(settings.fontSize + (increase ? 2 : -2), 32)) })}
                    onThemeChange={(theme) => onSettingsChange({ theme })}
                />
            </SidePanelOverlay>
        </>
    );
};


// ====================================================================
//  5. CHILD UI COMPONENTS
// ====================================================================
const TopBar = ({ title, chapter, onTocClick, onBookmarkClick, onBookmarksListClick, isBookmarked }) => (
    <div className={`fixed inset-x-0 top-0 w-full bg-gray-900 bg-opacity-90 text-white flex items-center justify-start p-2 sm:p-4 z-50 transition-all duration-300 shadow-lg`}>
        <button onClick={() => window.history.back()} title="Back to Library" className="bg-transparent border-none text-white text-xl sm:text-2xl cursor-pointer p-2 rounded-full hover:bg-gray-700 transition">
            <i className="fas fa-arrow-left"></i>
        </button>
        <button onClick={onTocClick} title="Table of Contents" className="bg-transparent border-none text-white text-xl sm:text-2xl cursor-pointer p-2 rounded-full hover:bg-gray-700 transition">
            <i className="fas fa-list-ul"></i>
        </button>
        <div className="flex flex-col justify-center items-center flex-grow text-center line-clamp-2 mx-2">
            <span className="text-sm sm:text-base font-bold line-clamp-1">{title}</span>
            <span className="text-xs sm:text-sm opacity-80 line-clamp-1">{chapter}</span>
        </div>
        <button className={`bg-transparent border-none text-xl sm:text-2xl cursor-pointer p-2 rounded-full transition ${isBookmarked ? 'text-blue-400 hover:text-blue-300' : 'text-white hover:bg-gray-700'}`} onClick={onBookmarkClick} title={isBookmarked ? "Remove Bookmark" : "Add Bookmark"}>
            <i className={isBookmarked ? "fas fa-bookmark" : "far fa-bookmark"}></i>
        </button>
        <button onClick={onBookmarksListClick} title="View Bookmarks" className="bg-transparent border-none text-white text-xl sm:text-2xl cursor-pointer p-2 rounded-full hover:bg-gray-700 transition">
            <i className="fas fa-book-bookmark"></i>
        </button>
    </div>
);

{/* NOTE FOR DEVELOPER:
    If the settings icon (gear) appears as a letter or is missing,
    it's likely that the Font Awesome stylesheet is not loaded correctly in your project's main HTML file.
    Ensure you have a <link> tag pointing to a valid Font Awesome CDN in your <head> section.
    Example: <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css" />
    This cannot be fixed from within this component file.
*/}
const BottomBar = ({ onSettingsClick, onFullscreenClick, onNext, onPrev }) => (
     <div className={`fixed inset-x-0 bottom-0 w-full bg-gray-900 bg-opacity-90 text-white flex items-center justify-center p-2 sm:p-4 z-50 transition-all duration-300 flex-wrap shadow-lg`}>
        <button onClick={onPrev} title="Previous Page" className="bg-transparent border-none text-white text-xl sm:text-2xl cursor-pointer p-2 rounded-full hover:bg-gray-700 transition">
            <i className="fas fa-arrow-left"></i>
        </button>
        <button onClick={onNext} title="Next Page" className="bg-transparent border-none text-white text-xl sm:text-2xl cursor-pointer p-2 rounded-full hover:bg-gray-700 transition mx-4">
            <i className="fas fa-arrow-right"></i>
        </button>
        <div className="flex ml-auto space-x-2">
            <button onClick={onFullscreenClick} title="Enter Fullscreen" className="bg-transparent border-none text-white text-xl sm:text-2xl cursor-pointer p-2 rounded-full hover:bg-gray-700 transition">
                <i className="fas fa-expand"></i>
            </button>
            <button onClick={onSettingsClick} title="Settings" className="bg-transparent border-none text-white text-xl sm:text-2xl cursor-pointer p-2 rounded-full hover:bg-gray-700 transition">
                <i className="fas fa-cog"></i>
            </button>
        </div>
    </div>
);

const SettingsPanel = ({ onFontSizeChange, onThemeChange, currentFontSize, currentTheme, isVisible }) => (
    <div 
        className={`fixed bottom-0 left-0 w-full bg-gray-900 text-white z-60 p-5 box-border transition-transform duration-300 rounded-t-xl shadow-2xl ${isVisible ? 'translate-y-0' : 'translate-y-full'}`}
        onClick={(e) => e.stopPropagation()} >
        <div className="flex items-center justify-between mb-4 sm:mb-6 border-b border-gray-700 pb-4">
			<span className="text-base sm:text-lg font-semibold">Font Size</span>
			<div className="flex items-center space-x-2 sm:space-x-3">
				<button onClick={() => onFontSizeChange(false)} className="bg-gray-700 border border-gray-600 text-white p-2 px-4 rounded-lg text-sm sm:text-base hover:bg-gray-600 transition">A-</button>
				<span className="w-12 text-center text-white font-medium text-base sm:text-lg">{currentFontSize}px</span> 
				<button onClick={() => onFontSizeChange(true)} className="bg-gray-700 border border-gray-600 text-white p-2 px-4 rounded-lg text-sm sm:text-base hover:bg-gray-600 transition">A+</button>
			</div>
		</div>
        <div className="flex items-center justify-between">
            <span className="text-base sm:text-lg font-semibold">Theme</span>
            <div className="flex space-x-2 sm:space-x-3">
				<button className={`p-2 px-4 rounded-lg text-sm sm:text-base transition border ${currentTheme === 'light' ? 'bg-white text-gray-900 border-white font-bold' : 'bg-gray-700 text-white border-gray-600 hover:bg-gray-600'}`} onClick={() => onThemeChange('light')}>Light</button>
				<button className={`p-2 px-4 rounded-lg text-sm sm:text-base transition border ${currentTheme === 'sepia' ? 'bg-yellow-100 text-gray-900 border-yellow-100 font-bold' : 'bg-gray-700 text-white border-gray-600 hover:bg-gray-600'}`} onClick={() => onThemeChange('sepia')}>Sepia</button>
				<button className={`p-2 px-4 rounded-lg text-sm sm:text-base transition border ${currentTheme === 'dark' ? 'bg-gray-200 text-gray-900 border-gray-200 font-bold' : 'bg-gray-700 text-white border-gray-600 hover:bg-gray-600'}`} onClick={() => onThemeChange('dark')}>Dark</button>
            </div>
        </div>
    </div>
);

const SidePanelOverlay = ({ isVisible, onClose, children }) => {
    if (!isVisible) return null;
    return ( <div className="fixed inset-0 z-60 bg-transparent transition-opacity duration-300" onClick={onClose} > {children} </div> );
};

const TocPanel = ({ toc, onChapterClick, currentChapterLabel, bookmarkedChapters, isVisible, onClose }) => (
    <SidePanelOverlay isVisible={isVisible} onClose={onClose}>
        <div className={`fixed top-0 left-0 h-full z-70 transition-transform duration-300 overflow-y-auto shadow-2xl bg-gray-50 text-gray-900 max-w-[320px] w-[85%] sm:w-80 ${isVisible ? 'translate-x-0' : '-translate-x-full'}`} onClick={(e) => e.stopPropagation()} >
            <h2 className="m-0 py-4 px-5 text-xl font-bold bg-gray-200 text-gray-800">Contents</h2>
            <ul className="list-none p-0 m-0">
                {toc.map((item, index) => {
                    const chapterLabel = item.label.trim();
                    const isCurrent = chapterLabel === currentChapterLabel;
                    const isBookmarked = bookmarkedChapters.has(chapterLabel);
                    const baseClasses = 'block py-3 px-5 text-base text-gray-700 border-b border-gray-200 hover:bg-gray-100 transition truncate relative';

                    let dynamicClasses = '';
                    if (isCurrent) {
                        // If it's the current chapter, it's always blue. Padding is adjusted if also bookmarked.
                        dynamicClasses = 'font-bold text-blue-600 border-l-4 border-blue-600 bg-blue-50';
                        dynamicClasses += isBookmarked ? ' pl-10' : ' pl-[16px]';
                    } else if (isBookmarked) {
                        // If it's just bookmarked (not current), it gets yellow styling.
                        dynamicClasses = 'font-semibold text-yellow-700 pl-10';
                    }

                    return (
                        <li key={index}>
                            <a href={item.href} className={`${baseClasses} ${dynamicClasses}`} onClick={(e) => { e.preventDefault(); onChapterClick(item.href); }}>
                                {isBookmarked && <i className="fas fa-bookmark absolute left-3 top-1/2 -translate-y-1/2 text-sm text-yellow-500"></i>}
                                {chapterLabel}
                            </a>
                        </li>
                    );
                })}
            </ul>
        </div>
    </SidePanelOverlay>
);

const BookmarksPanel = ({ bookmarks, onBookmarkClick, onBookmarkDelete, isVisible, onClose }) => (
    <SidePanelOverlay isVisible={isVisible} onClose={onClose}>
        <div className={`fixed top-0 right-0 h-full z-70 transition-transform duration-300 overflow-y-auto shadow-2xl bg-gray-50 text-gray-900 max-w-[320px] w-[85%] sm:w-80 ${isVisible ? 'translate-x-0' : 'translate-x-full'}`} onClick={(e) => e.stopPropagation()} >
            <h2 className="m-0 py-4 px-5 text-xl font-bold bg-gray-200 text-gray-800">Bookmarks</h2>
            <ul className="list-none p-0 m-0">
                {bookmarks.length === 0 ? (
                    <li className="p-4 text-gray-500 text-center">No bookmarks yet.</li>
                ) : (
                    bookmarks.map((bookmark, index) => (
                        <li key={`${bookmark.cfi}-${index}`} onClick={() => onBookmarkClick(bookmark.cfi)} className="flex justify-between items-center p-3 px-5 border-b border-gray-200 cursor-pointer hover:bg-gray-100 transition">
                            <div className="flex flex-col flex-grow truncate">
                                <span className="font-semibold text-sm text-gray-800 mb-1 line-clamp-2">{bookmark.chapter}</span>
                                <span className="text-gray-600 text-sm line-clamp-2">{bookmark.text}</span>
                                <span className="text-gray-500 text-xs mt-1">{new Date(bookmark.createdAt).toLocaleString()}</span>
                            </div>
                            <button onClick={(e) => { e.stopPropagation(); onBookmarkDelete(bookmark.cfi); }} className="bg-transparent border-none text-red-600 text-xl cursor-pointer p-2 ml-2 hover:text-red-800 transition">&times;</button>
                        </li>
                    ))
                )}
            </ul>
        </div>
    </SidePanelOverlay>
);

// ====================================================================
//                       COMPONENT EXPORT
// ====================================================================
export default function EpubReader() {
    return <ReaderComponent />;
}
