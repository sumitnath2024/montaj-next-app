// app/components/EpubSampleViewer.jsx (REVISED)
"use client";

import { useEffect, useState, useRef } from 'react';
import { ReactReader } from 'react-reader';
// NOTE: You will need to install react-reader: npm install react-reader

// We assume this CSS is imported/available globally or in this component's scope
// import 'react-reader/styles.css'; 

export default function EpubSampleViewer({ url, lang }) {
    const readerRef = useRef(null);
    const [location, setLocation] = useState(0);
    // 🎯 NEW STATE: Track if the component is mounted (client-side)
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        // Ensure this hook runs only on the client
        setIsClient(true); 
        
        if (url) {
            // Set an initial location to skip any cover page or introductory text
            const timer = setTimeout(() => {
                setLocation(0.1); 
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [url]);

    if (!url) {
        return null;
    }

    // 🎯 Only render the <ReactReader> if we are confirmed on the client
    if (!isClient) {
        return (
             <div className="mt-8">
                 <h2 className="font-serif text-2xl font-semibold text-stone-800 border-b pb-2">
                     {lang === 'bn' ? 'ব্লগ কনটেন্টের কিছু অংশ' : 'A Glimpse of the Blog Content'}
                 </h2>
                 <div className="text-center py-10 text-stone-500">
                     Initializing preview...
                 </div>
             </div>
        );
    }
    
    const title = lang === 'bn' ? 'ব্লগ কনটেন্টের কিছু অংশ' : 'A Glimpse of the Blog Content';
    const readerStyles = {
        container: {
            height: '400px', 
            border: '1px solid #e0e0e0',
            borderRadius: '8px',
            overflow: 'hidden'
        },
        epubView: {
            padding: '0' 
        },
    };
    

    return (
        <div className="mt-8">
            <h2 className="font-serif text-2xl font-semibold text-stone-800 border-b pb-2">{title}</h2>
            <div className="mt-4" style={readerStyles.container}>
                <ReactReader
                    url={url}
                    title={title}
                    location={location}
                    locationChanged={setLocation}
                    showToc={false} 
                    showFwdBack={true} 
                    getRendition={(rendition) => {
                        readerRef.current = rendition;
                        // Example: Disable selection/copying in the preview
                        rendition.hooks.content.register((contents) => {
                            // Only apply styles if element exists
                            if (contents.document.body) {
                                contents.document.body.style.userSelect = 'none';
                                contents.document.body.style.pointerEvents = 'none'; 
                            }
                        });
                    }}
                />
            </div>
            <p className="text-sm text-stone-500 mt-2 text-center">
                (This is a sample preview. Purchase or subscribe to read the full content.)
            </p>
        </div>
    );
}