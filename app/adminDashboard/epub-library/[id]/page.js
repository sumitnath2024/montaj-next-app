// app/adminDashboard/epub-library/[id]/page.js
"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { db } from '../../../../firebase/config';
import Link from 'next/link';
import Image from 'next/image';

export default function EpubDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { id } = params;

  const [epub, setEpub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (id) {
      const fetchEpub = async () => {
        try {
          setLoading(true);
          const docRef = db.collection('epub_library').doc(id);
          const docSnap = await docRef.get();

          if (docSnap.exists) {
            setEpub({ id: docSnap.id, ...docSnap.data() });
          } else {
            setError("Sorry, we couldn't find that EPUB.");
          }
        } catch (err) { // This is the corrected line
          console.error("Error fetching document:", err);
          setError("Failed to fetch EPUB data.");
        } finally {
          setLoading(false);
        }
      };
      fetchEpub();
    }
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-orange-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center mt-10 p-4">
        <p className="text-red-500 text-lg">{error}</p>
        <Link href="/adminDashboard/epub-library" className="text-blue-500 hover:underline mt-4 inline-block">
          &larr; Back to Library
        </Link>
      </div>
    );
  }
  
  if (!epub) return null;

  return (
    <div className="container mx-auto p-4 md:p-8">
        <div className="bg-white rounded-xl shadow-lg p-6 md:p-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Left Column: Cover Image */}
                <div className="md:col-span-1">
                    <Image
                        src={epub.coverUrl || '/img/placeholder.jpg'}
                        alt={epub.name}
                        width={400}
                        height={600}
                        className="rounded-md shadow-md w-full h-auto object-contain"
                        priority
                    />
                </div>

                {/* Right Column: Details */}
                <div className="md:col-span-2 flex flex-col">
                    <div className="flex-grow space-y-4">
                        <h1 className="font-serif text-3xl font-bold text-gray-800">{epub.name}</h1>
                        <p className="text-lg text-gray-500">{epub.ename}</p>

                        <div className="border-t pt-4">
                            <p className="text-gray-700"><strong>Author:</strong> {epub.author || 'N/A'}</p>
                            <p className="text-gray-700"><strong>Author (English):</strong> {epub.eauthor || 'N/A'}</p>
                        </div>
                        <div className="space-y-2">
                            <p className="text-sm font-semibold text-gray-500">ACCESS & PRICE</p>
                            <p><span className="font-bold">Model:</span> <span className="capitalize bg-gray-100 px-2 py-1 rounded-full text-sm">{epub.accessModel || 'N/A'}</span></p>
                            <p><span className="font-bold">Price:</span> ₹{epub.sellPrice || 0}</p>
                        </div>
                        <div className="space-y-2">
                            <p className="text-sm font-semibold text-gray-500">ABOUT THE BOOK</p>
                            <p className="text-gray-600 whitespace-pre-wrap">{epub.description || 'No description available.'}</p>
                        </div>
                        <div className="space-y-2">
                            <p className="text-sm font-semibold text-gray-500">ABOUT THE AUTHOR</p>
                            <p className="text-gray-600 whitespace-pre-wrap">{epub.authorBio || 'No author bio available.'}</p>
                        </div>
                    </div>

                    <div className="flex items-center flex-wrap gap-3 pt-4 border-t mt-auto">
                        <button 
                            onClick={() => router.back()} 
                            className="bg-gray-500 text-white font-bold py-2 px-4 rounded hover:bg-gray-600"
                        >
                            &larr; Back to Library
                        </button>
                        {epub.sampleUrl && <Link href={`/epub-reader?url=${encodeURIComponent(epub.sampleUrl)}`} className="bg-blue-500 text-white font-bold py-2 px-4 rounded hover:bg-blue-600">View Sample</Link>}
                        {epub.fullUrl && <Link href={`/epub-reader?url=${encodeURIComponent(epub.fullUrl)}`} className="bg-green-500 text-white font-bold py-2 px-4 rounded hover:bg-green-600">View Full EPUB</Link>}
                    </div>
                </div>
            </div>
        </div>
    </div>
  );
}