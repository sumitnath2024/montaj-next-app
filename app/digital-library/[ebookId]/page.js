// app/digital-library/[ebookId]/page.js
import { notFound } from 'next/navigation';
import { db } from '../../../firebase/config';
import EbookActionButtons from '../../components/EbookActionButtons';
import IconMenu from '../../components/layout/IconMenu';
import BookReviews from '../../components/BookReviews';
import BookImageGallery from '../../components/BookImageGallery';
import SocialShareButtons from '../../components/SocialShareButtons';
import Link from 'next/link'; // Added this import
// --- ADDED: Import the BackButton client component ---
import BackButton from '../../components/BackButton'; 

// --- HELPER FUNCTIONS ---
const labels = {
  // --- ADDED/UPDATED: Label for the back button ---
  bn: { author: 'লেখক:', category: 'বিভাগ:', description: 'বর্ণনা:', authorBio: 'লেখক পরিচিতি:', reviews: 'পাঠক প্রতিক্রিয়া:', back: 'পূর্বের পেজে ফিরে যান' },
  en: { author: 'Author:', category: 'Category:', description: 'Description:', authorBio: 'About the Author:', reviews: 'Reviews:', back: 'Return to Previous Page' }
};

function detectLanguage(text = '') {
  const bengaliRegex = /[\u0980-\u09FF]/;
  return bengaliRegex.test(text) ? 'bn' : 'en';
}

// --- SEO Metadata Generation (No Change) ---
export async function generateMetadata({ params }) {
	const { ebookId } = await params;
    const bookDoc = await db.collection('epub_library').doc(ebookId).get();
    if (!bookDoc.exists) {
        return { title: 'Book Not Found' };
    }
    const book = bookDoc.data();
    const pageUrl = `https://www.montajpublishinghouse.in/digital-library/${ebookId}`;
    const description = book.description ? book.description.substring(0, 160) : `Read "${book.name}" by ${book.author} on Montaj.`;

    return {
        title: `${book.name} by ${book.author} | Montaj Publishing`,
        description: description,
        openGraph: {
            title: book.name,
            description: description,
            url: pageUrl,
            images: [ { url: book.coverUrl || 'https://www.montajpublishinghouse.in/img/logo.png', width: 800, height: 600, } ],
            type: 'book',
        },
        twitter: {
            card: 'summary_large_image',
            title: book.name,
            description: description,
            images: [book.coverUrl || 'https://www.montajpublishinghouse.in/img/logo.png'],
        },
    };
}

// --- Data Fetching Function (No Change) ---
async function getBookData(ebookId) {
    const bookDoc = await db.collection('epub_library').doc(ebookId).get();
    if (!bookDoc.exists) notFound();
    
    const bookData = { id: bookDoc.id, ...bookDoc.data() };
    for (const key in bookData) {
        if (bookData[key] && typeof bookData[key].toDate === 'function') {
            bookData[key] = bookData[key].toDate().toISOString();
        }
    }
    if (bookData.subcategory) {
        try {
            const catDoc = await db.collection("categories").where("name", "==", "Books").limit(1).get();
            if (!catDoc.empty) {
                const booksCatId = catDoc.docs[0].id;
                const subcategoryDoc = await db.collection("categories").doc(booksCatId).collection("subcategories").doc(bookData.subcategory).get();
                if (subcategoryDoc.exists) bookData.subcategoryName = subcategoryDoc.data().name;
            }
        } catch (error) { console.error("Could not fetch subcategory:", error); }
    }
    
    return bookData;
}

// NEW: Component to hold the ebook metadata fields for mobile view
function EbookMetadata({ book, L }) {
    return (
        // This div is shown on screens smaller than 'md'
        <div className="md:hidden">
            <h1 className="font-serif text-4xl font-bold text-stone-900">{book.name}</h1>
            {book.author && <p className="mt-2 text-xl text-stone-600"><strong>{L.author}</strong> {book.author}</p>}
            {book.subcategoryName && <p className="mt-1 text-lg text-stone-600"><strong>{L.category}</strong> {book.subcategoryName}</p>}
        </div>
    );
}


// --- Main Page Component (MODIFIED) ---
export default async function EbookDetailPage({ params }) {
	const { ebookId } = await params;
    const book = await getBookData(ebookId);
    const lang = detectLanguage(book.name);
    const L = labels[lang];
    const displayRating = book.rating || 0;

    // Price Calculation Logic
    const showPrice = book.accessModel === 'payment' || book.accessModel === 'both';
    let finalPrice = 0;
    if (showPrice && book.sellPrice) {
        finalPrice = Math.round(book.sellPrice - (book.sellPrice * (book.discount || 0) / 100));
    }

    return (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
			<IconMenu />

            {/* --- START: ADDED BACK BUTTON --- */}
            {/* ... BackButton component can be added here if needed ... */}
            {/* --- END: ADDED BACK BUTTON --- */}
            
            {/* 🎯 CHANGE: Show Title/Author/Category ABOVE the image on mobile screens (md:hidden) */}
            <EbookMetadata book={book} L={L} /> 

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 mt-4 md:mt-0">
                
                {/* Image Gallery Column */}
                <BookImageGallery coverUrl={book.coverUrl} sampleUrls={[]} />
                
                {/* Content Column */}
                <div className="col-span-2">
                    
                    {/* 🎯 CHANGE: Hide Title/Author/Category on mobile screens (hidden md:block) 
                        It is shown in the EbookMetadata component above for mobile. */}
                    <div className="hidden md:block">
                        <h1 className="font-serif text-4xl font-bold text-stone-900">{book.name}</h1>
                        
                        {/* CONDITIONALLY RENDER AUTHOR */}
                        {book.author && <p className="mt-2 text-xl text-stone-600"><strong>{L.author}</strong> {book.author}</p>}
                        
                        {/* CONDITIONALLY RENDER CATEGORY */}
                        {book.subcategoryName && <p className="mt-1 text-lg text-stone-600"><strong>{L.category}</strong> {book.subcategoryName}</p>}
                    </div>

                    <div className="mt-4 flex items-center space-x-6 text-md text-gray-600">
                        {/* CONDITIONAL RENDER FOR STATS */}
                        {(book.viewCount || 0) > 0 && <span className="flex items-center" title="Total views"><i className="fas fa-eye mr-2"></i> {book.viewCount}</span>}
                        {(book.likeCount || 0) > 0 && <span className="flex items-center" title="Total likes"><i className="fas fa-thumbs-up mr-2"></i> {book.likeCount}</span>}
                        {(book.rating || 0) > 0 && <span className="flex items-center text-yellow-500 font-bold" title="Average rating"><i className="fas fa-star mr-2"></i> {displayRating}</span>}
                    </div>

                    {/* Price Display Box */}
                    {(showPrice && (book.sellPrice || book.discount)) ? (
                        <div className="my-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
                            {book.discount > 0 ? (
                                // Case 1: Price with discount
                                <div>
                                    <span className="text-3xl font-bold text-green-600">
                                        ₹{finalPrice}
                                    </span>
                                    <span className="text-xl line-through text-gray-500 ml-3">
                                        ₹{book.sellPrice}
                                    </span>
                                    <span className="ml-4 px-2 py-1 bg-red-200 text-red-800 text-sm font-semibold rounded-md">
                                        {book.discount}% OFF
                                    </span>
                                </div>
                            ) : (
                                // Case 2: Price with no discount
                                <div>
                                    <span className="text-3xl font-bold text-green-600">
                                        ₹{book.sellPrice || 0}
                                    </span>
                                </div>
                            )}
                            <p className="text-sm text-gray-600 mt-1">
                                {book.accessModel === 'both' ? 'Buy now or read with subscription' : 'Buy now to get full access'}
                            </p>
                        </div>
                    ) : null}
                    {/* End Price Display Box */}

                    <div className="mt-8">
                        <EbookActionButtons book={book} />
                    </div>
                    
                    <SocialShareButtons book={book} />

                    {/* CONDITIONALLY RENDER DESCRIPTION */}
                    {book.description && (
                        <div className="mt-8">
                            <h2 className="font-serif text-2xl font-semibold text-stone-800 border-b pb-2">{L.description}</h2>
                            <p className="mt-4 text-stone-700 leading-relaxed whitespace-pre-wrap">{book.description}</p>
                        </div>
                    )}
                     
                    {/* CONDITIONALLY RENDER AUTHOR BIO */}
                    {book.authorBio && (
                        <div className="mt-8">
                            <h2 className="font-serif text-2xl font-semibold text-stone-800 border-b pb-2">{L.authorBio}</h2>
                            <p className="mt-4 text-stone-700 leading-relaxed whitespace-pre-wrap">{book.authorBio}</p>
                        </div>
                    )}
                </div>
            </div>
            <div className="mt-12">
                <h2 className="font-serif text-3xl font-semibold text-stone-800 border-b pb-3 mb-6">{L.reviews}</h2>
                <BookReviews bookId={book.id} />
            </div>
        </div>
    );
}