// app/book/[id]/page.js

import { db } from '../../../firebase/config';
import Image from 'next/image';

// Component Imports
import AddToCartButton from '../../components/AddToCartButton';
import BookReviews from '../../components/BookReviews';
import BookImageGallery from '../../components/BookImageGallery';
import IconMenu from '../../components/layout/IconMenu';
import ShareButtons from '../../components/ShareButtons'; 
import SendEnquiryButton from '../../components/SendEnquiryButton';
import BookNavigationArrows from '../../components/BookNavigationArrows';


// --- HELPER FUNCTIONS & LABELS ---

/**
 * Labels for both Bengali and English. 
 * Includes the button text requested for dynamic language switching.
 */
const labels = {
  bn: { 
    author: 'লেখক:', 
    publisher: 'প্রকাশক:', 
    description: 'বর্ণনা:', 
    reviews: 'রিভিউসমূহ:', 
    home: 'পূর্বের পেজে ফিরে যান',
    addToCart: 'কার্টে যোগ করুন',
    sendEnquiry: 'অনুসন্ধান পাঠান'
  }, 
  en: { 
    author: 'Author:', 
    publisher: 'Publisher:', 
    description: 'Description:', 
    reviews: 'Reviews:', 
    home: 'Return to Previous Page',
    addToCart: 'Add to Cart',
    sendEnquiry: 'Send Enquiry'
  } 
};

/**
 * Detects if the text contains Bengali characters.
 */
function detectLanguage(text = '') {
  const bengaliRegex = /[\u0980-\u09FF]/;
  return bengaliRegex.test(text) ? 'bn' : 'en';
}

async function getBookData(bookId) {
  try {
    const bookDoc = await db.collection('book_inventory').doc(bookId).get();
    if (!bookDoc.exists) return null;
    const data = bookDoc.data();
    
    // Convert Firestore timestamps to strings for serialization
    Object.keys(data).forEach(key => {
      if (data[key] && typeof data[key].toDate === 'function') {
        data[key] = data[key].toDate().toDateString();
      }
    });
    return { id: bookDoc.id, ...data };
  } catch (error) {
    console.error("Error fetching book:", error);
    return null;
  }
}

async function getReviewCount(bookId) {
  try {
    const reviewsSnapshot = await db.collection("books").doc(bookId).collection("reviews").get();
    return reviewsSnapshot.size;
  } catch (error) {
    return 0;
  }
}

async function getNeighboringBookIds(bookId) {
  try {
    const bookDoc = await db.collection('book_inventory').doc(bookId).get();
    if (!bookDoc.exists || !bookDoc.data().createdAt) {
      return { prevId: null, nextId: null }; 
    }
    
    const currentTimestamp = bookDoc.data().createdAt;

    const nextSnapshot = await db.collection('book_inventory')
      .where('createdAt', '>', currentTimestamp)
      .orderBy('createdAt', 'asc')
      .limit(1)
      .get();
    const nextId = nextSnapshot.empty ? null : nextSnapshot.docs[0].id;

    const prevSnapshot = await db.collection('book_inventory')
      .where('createdAt', '<', currentTimestamp)
      .orderBy('createdAt', 'desc')
      .limit(1)
      .get();
    const prevId = prevSnapshot.empty ? null : prevSnapshot.docs[0].id;

    return { prevId, nextId };
  } catch (error) {
    console.error("Error fetching neighboring book IDs:", error);
    return { prevId: null, nextId: null };
  }
}

function generateBookSchema(book, finalPrice, originalPrice, reviewCount) {
    const baseUrl = 'https://www.montajpublishinghouse.in';
    const bookUrl = `${baseUrl}/book/${book.id}`;
    
    const schema = {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": book.name,
        "description": book.description?.substring(0, 160) || `Buy ${book.name} online.`,
        "url": bookUrl,
        "image": book.coverUrl,
        "author": {
            "@type": "Person",
            "name": book.author || book.publisher, 
        },
        "offers": {
            "@type": "Offer",
            "url": bookUrl,
            "priceCurrency": "INR",
            "price": finalPrice.toFixed(2),
            "priceValidUntil": new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0], 
            "itemCondition": "https://schema.org/NewCondition",
            "availability": "https://schema.org/InStock",
            ...(originalPrice !== finalPrice && { 
                "priceSpecification": {
                    "@type": "UnitPriceSpecification",
                    "price": originalPrice.toFixed(2),
                    "priceType": "https://schema.org/ListPrice"
                }
            })
        },
        ...(reviewCount > 0 && {
            "aggregateRating": {
                "@type": "AggregateRating",
                "ratingValue": "4.5", 
                "reviewCount": reviewCount,
            }
        })
    };
    return JSON.stringify(schema);
}

// --- METADATA GENERATION ---

export async function generateMetadata({ params }) {
  const { id } = await params;
  const book = await getBookData(id);
  
  if (!book) return { title: 'Book Not Found' };

  const title = `${book.name} by ${book.author} | Montaj Publishing`;
  const description = book.description?.substring(0, 160) || `Buy ${book.name} online.`;
  const timestamp = book.updatedAt ? new Date(book.updatedAt).getTime() : new Date().getTime();
  const imageUrlWithCacheBuster = `${book.coverUrl}?v=${timestamp}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `https://www.montajpublishinghouse.in/book/${book.id}`,
      type: 'book', 
      images: [{ url: imageUrlWithCacheBuster, width: 800, height: 600, alt: book.name }],
    },
    twitter: {
      card: 'summary_large_image', 
      title,
      description,
      images: [imageUrlWithCacheBuster], 
    },
  };
}

// Sub-component for Mobile View Metadata
function BookMetadata({ book, L }) {
    return (
        <div className="md:hidden">
            <h1 className="font-serif text-4xl font-bold text-stone-900">{book.name}</h1>
            {book.author && <p className="mt-2 text-xl text-stone-600"><strong>{L.author}</strong> {book.author}</p>}
            {book.publisher && <p className="mt-1 text-lg text-stone-600"><strong>{L.publisher}</strong> {book.publisher}</p>}
        </div>
    );
}

// --- MAIN PAGE COMPONENT ---

export default async function BookPage({ params }) {
  const { id } = await params;
  const [book, reviewCount, neighboringIds] = await Promise.all([
    getBookData(id),
    getReviewCount(id),
    getNeighboringBookIds(id)
  ]);

  if (!book) {
    return <p className="text-center py-20">দুঃখিত, এই বইটি খুঁজে পাওয়া যায়নি।</p>;
  }

  // LANGUAGE DETECTION
  const lang = detectLanguage(book.name);
  const L = labels[lang]; // Selects either Bengali or English labels

  const originalPrice = parseFloat(book.sellPrice || 0);
  const discount = parseFloat(book.discount || 0);
  const finalPrice = originalPrice - (originalPrice * (discount / 100));
  
  const bookSchema = generateBookSchema(book, finalPrice, originalPrice, reviewCount);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <script 
        type="application/ld+json" 
        dangerouslySetInnerHTML={{ __html: bookSchema }} 
      />
      
      <BookNavigationArrows 
        prevId={neighboringIds.prevId} 
        nextId={neighboringIds.nextId} 
        lang={lang}
      />
      <IconMenu />      
      
      {/* Show Title/Author/Publisher ABOVE the gallery on mobile */}
      <BookMetadata book={book} L={L} />
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 mt-4 md:mt-0">
        
        {/* Book Image Gallery */}
        <BookImageGallery coverUrl={book.coverUrl} sampleUrls={book.sampleUrls} />

        {/* Book Details Column */}
        <div className="col-span-2">
            
          {/* Hide Title/Author/Publisher on mobile (already shown above) */}
          <div className="hidden md:block">
            <h1 className="font-serif text-4xl font-bold text-stone-900">{book.name}</h1>
            {book.author && <p className="mt-2 text-xl text-stone-600"><strong>{L.author}</strong> {book.author}</p>}
            {book.publisher && <p className="mt-1 text-lg text-stone-600"><strong>{L.publisher}</strong> {book.publisher}</p>}
          </div>
          
          <div className="mt-6 md:mt-4">
            <p className="text-3xl font-bold text-stone-900">
              ₹{finalPrice.toFixed(2)}
            </p>
            {discount > 0 && (
              <div className="flex items-baseline gap-3">
                <p className="text-xl text-stone-500 line-through">₹{originalPrice.toFixed(2)}</p>
                <p className="text-lg font-semibold text-green-600">({discount}% OFF)</p>
              </div>
            )}
          </div>

          {/* DYNAMIC LANGUAGE BUTTONS */}
          <div className="mt-8">
            <AddToCartButton 
              book={book} 
              label={L.addToCart} // Pass dynamic label based on language
            />
          </div>
          <div className="mt-4">
            <SendEnquiryButton 
              bookId={book.id} 
              bookName={book.name} 
              lang={lang} // Pass language to handle internal modal strings
            />
          </div>

          <ShareButtons bookTitle={book.name} />

          {book.description && (
            <div className="mt-8">
              <h2 className="font-serif text-2xl font-semibold text-stone-800 border-b pb-2">{L.description}</h2>
              <p className="mt-4 text-stone-700 leading-relaxed whitespace-pre-wrap">{book.description}</p>
            </div>
          )}
        </div>
      </div>
      
      {reviewCount > 0 && (
        <div className="mt-12">
          <h2 className="font-serif text-3xl font-semibold text-stone-800 border-b pb-3 mb-6">{L.reviews}</h2>
          <BookReviews bookId={book.id} />
        </div>
      )}
    </div>
  );
}