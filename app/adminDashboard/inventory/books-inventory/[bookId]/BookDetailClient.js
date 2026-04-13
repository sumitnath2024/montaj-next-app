// app/adminDashboard/inventory/books-inventory/[bookId]/BookDetailClient.js
"use client";

import { useState, useEffect } from 'react';
import { db } from '../../../../../firebase/config';
import { useRouter } from 'next/navigation';

// ADDED: Simple local modal component for image viewing
const SimpleImageModal = ({ url, onClose }) => {
    return (
        <div 
            className="fixed inset-0 bg-black bg-opacity-75 z-50 flex justify-center items-center p-4"
            onClick={onClose} // Closes modal when clicking outside
        >
            <div 
                className="bg-white p-4 rounded-lg shadow-2xl relative max-w-4xl max-h-[90vh]"
                onClick={(e) => e.stopPropagation()} // Prevents closing when clicking inside
            >
                <button 
                    onClick={onClose} 
                    className="absolute top-2 right-2 bg-red-600 text-white rounded-full h-8 w-8 flex items-center justify-center text-xl font-bold z-10"
                >&times;</button>
                <img 
                    src={url} 
                    alt="Sample View" 
                    className="max-h-[80vh] w-auto object-contain"
                />
            </div>
        </div>
    );
};


// MODIFIED: Accepts bookId directly as a prop from the Server Component wrapper (page.js)
export default function BookDetailClient({ bookId }) {
  const router = useRouter();
  // const { bookId } = params; // REMOVED: Accessing bookId via prop instead of params object
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);

  // State for the local sample viewer modal
  const [isSampleModalOpen, setIsSampleModalOpen] = useState(false);
  const [currentSampleUrl, setCurrentSampleUrl] = useState('');

  // Handler to open the local modal
  const handleOpenSampleModal = (url) => {
      setCurrentSampleUrl(url);
      setIsSampleModalOpen(true);
  };
  
  // Handler to close the local modal
  const handleCloseSampleModal = () => {
      setIsSampleModalOpen(false);
      setCurrentSampleUrl('');
  };


  useEffect(() => {
    if (!bookId) return;

    // Fetch the specific book data
    const fetchBook = async () => {
      try {
        const docRef = db.collection('book_inventory').doc(bookId);
        const docSnap = await docRef.get();

        if (docSnap.exists) {
          const bookData = { id: docSnap.id, ...docSnap.data() };
          
          // --- Data Enrichment (Fetching Store/Rack Names) ---
          if (bookData.store) {
            const storeSnap = await db.collection('stores').doc(bookData.store).get();
            bookData.storeName = storeSnap.exists ? storeSnap.data().name : 'N/A';

            if (bookData.rack) {
              const rackSnap = await db.collection('stores').doc(bookData.store).collection('racks').doc(bookData.rack).get();
              bookData.rackName = rackSnap.exists ? rackSnap.data().name : 'N/A';
            }
          }
          
          setBook(bookData);
        } else {
          alert("Book not found!");
          router.push('/adminDashboard/inventory/books-inventory'); 
        }
      } catch (error) {
        console.error("Error fetching book details:", error);
        alert("Error fetching book details.");
      } finally {
        setLoading(false);
      }
    };

    fetchBook();
  }, [bookId, router]); // Dependency array uses bookId prop

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen w-full">
        <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-blue-500"></div>
      </div>
    );
  }

  if (!book) {
      return <div className="text-center text-red-500 p-8">Book data could not be loaded.</div>;
  }
  
  // Format Timestamp for display
  const publishedDate = book.publishingDate?.seconds 
    ? new Date(book.publishingDate.seconds * 1000).toLocaleString() 
    : 'N/A';

  // --- Render Book Details ---
  return (
    <div className="bg-white p-8 rounded-lg shadow-xl max-w-4xl mx-auto">
      <button onClick={() => router.back()} className="mb-6 text-blue-500 hover:text-blue-700 font-semibold flex items-center">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
        Back to Inventory
      </button>

      <h1 className="text-3xl font-bold border-b pb-2 mb-4 text-gray-800">{book.name}</h1>
      <h2 className="text-xl font-semibold mb-6 text-gray-600">({book.ename})</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1">
          <img src={book.coverUrl || '/img/placeholder.jpg'} alt={`Cover of ${book.name}`} className="w-full h-auto object-contain rounded-lg shadow-md mb-4"/>
          <div className="text-center">
            <p className={`text-xl font-bold ${book.quantity <= book.minQty ? 'text-red-600' : 'text-green-600'}`}>
                Stock: {book.quantity} {book.uom}
            </p>
            <p className="text-sm text-gray-500">Min. Quantity: {book.minQty}</p>
          </div>
        </div>
        
        <div className="md:col-span-2 space-y-4">
          <div className="grid grid-cols-2 gap-4 border-b pb-3">
            <DetailItem label="Author (BN)" value={book.author} />
            <DetailItem label="Author (EN)" value={book.eauthor} />
            <DetailItem label="Publisher (BN)" value={book.publisher} />
            <DetailItem label="Publisher (EN)" value={book.epublisher} />
            <DetailItem label="Published Date" value={publishedDate} />
            <DetailItem label="Rating" value={`${book.rating || '0'}/5`} />
          </div>

          <div className="grid grid-cols-2 gap-4 border-b pb-3">
            <DetailItem label="Cost Price" value={`₹${book.costPrice || '0.00'}`} />
            <DetailItem label="CP Discount" value={`${book.cpdiscount || '0'}%`} />
            <DetailItem label="Selling Price" value={`₹${book.sellPrice || '0.00'}`} />
            <DetailItem label="SP Discount" value={`${book.discount || '0'}%`} />
            <DetailItem label="CGST/IGST" value={`${book.cgst || '0'}% / ${book.igst || '0'}%`} />
            <DetailItem label="Location" value={`${book.storeName || 'N/A'} / ${book.rackName || 'N/A'}`} />
          </div>

          <div>
            <h4 className="font-semibold text-gray-700">About the Author:</h4>
            <p className="text-gray-600 text-sm italic whitespace-pre-wrap">{book.authorBio || 'No bio provided.'}</p>
          </div>
          <div>
            <h4 className="font-semibold text-gray-700">About the Book:</h4>
            <p className="text-gray-600 text-sm whitespace-pre-wrap">{book.description || 'No description provided.'}</p>
          </div>
        </div>
      </div>

      <div className="mt-8 border-t pt-4">
        <h3 className="text-xl font-semibold mb-3">Sample Pages</h3>
        <div className="flex flex-wrap gap-4">
          {(book.sampleUrls || []).map((url, index) => url && (
            <img 
              key={index} 
              src={url} 
              alt={`Sample ${index + 1}`} 
              onClick={() => handleOpenSampleModal(url)}
              className="h-40 w-auto object-contain border p-1 rounded shadow-sm cursor-pointer hover:shadow-lg transition"
            />
          ))}
        </div>
      </div>
      
      {/* RENDER LOCAL MODAL */}
      {isSampleModalOpen && (
          <SimpleImageModal url={currentSampleUrl} onClose={handleCloseSampleModal} />
      )}
    </div>
  );
}

// Simple component for consistent detail display
const DetailItem = ({ label, value }) => (
    <div>
        <span className="text-xs font-medium text-gray-500 block">{label}</span>
        <span className="text-sm font-medium text-gray-800">{value}</span>
    </div>
);