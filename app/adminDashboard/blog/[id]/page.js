// app/adminDashboard/blog/[id]/page.js
"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { db } from '../../../../firebase/config';
import Link from 'next/link';
import Image from 'next/image';

export default function BlogDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { id } = params;

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (id) {
      const fetchPost = async () => {
        try {
          setLoading(true);
          // Fetch from the 'blog_posts' collection
          const docRef = db.collection('blog_posts').doc(id);
          const docSnap = await docRef.get();

          if (docSnap.exists) {
            setPost({ id: docSnap.id, ...docSnap.data() });
          } else {
            setError("Sorry, we couldn't find that blog post.");
          }
        } catch (err) {
          console.error("Error fetching document:", err);
          setError("Failed to fetch post data.");
        } finally {
          setLoading(false);
        }
      };
      fetchPost();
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
        <Link href="/adminDashboard/blog" className="text-blue-500 hover:underline mt-4 inline-block">
          &larr; Back to Blog Posts
        </Link>
      </div>
    );
  }
  
  if (!post) return null;

  return (
    <div className="container mx-auto p-4 md:p-8">
        <div className="bg-white rounded-xl shadow-lg p-6 md:p-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Left Column: Cover Image */}
                <div className="md:col-span-1">
                    <Image
                        src={post.featuredImageUrl || '/img/placeholder.jpg'} // Use featuredImageUrl
                        alt={post.title} // Use title
                        width={400}
                        height={600}
                        className="rounded-md shadow-md w-full h-auto object-contain"
                        priority
                    />
                </div>

                {/* Right Column: Details */}
                <div className="md:col-span-2 flex flex-col">
                    <div className="flex-grow space-y-4">
                        <h1 className="font-serif text-3xl font-bold text-gray-800">{post.title}</h1> {/* Use title */}
                        <p className="text-lg text-gray-500">{post.etitle}</p> {/* Use etitle */}

                        <div className="border-t pt-4">
                            <p className="text-gray-700"><strong>Author:</strong> {post.authorName || 'N/A'}</p> {/* Use authorName */}
                            <p className="text-gray-700"><strong>Author (English):</strong> {post.eauthorName || 'N/A'}</p> {/* Use eauthorName */}
                        </div>
                        <div className="space-y-2">
                            <p className="text-sm font-semibold text-gray-500">ACCESS</p>
                            <p><span className="font-bold">Model:</span> <span className="capitalize bg-gray-100 px-2 py-1 rounded-full text-sm">{post.accessModel || 'N/A'}</span></p>
                            {/* Price field removed */}
                        </div>
                        <div className="space-y-2">
                            <p className="text-sm font-semibold text-gray-500">EXCERPT / SHORT DESCRIPTION</p>
                            <p className="text-gray-600 whitespace-pre-wrap">{post.excerpt || 'No description available.'}</p> {/* Use excerpt */}
                        </div>
                        <div className="space-y-2">
                            <p className="text-sm font-semibold text-gray-500">ABOUT THE AUTHOR</p>
                            <p className="text-gray-600 whitespace-pre-wrap">{post.authorBio || 'No author bio available.'}</p>
                        </div>
                    </div>

                    <div className="flex items-center flex-wrap gap-3 pt-4 border-t mt-auto">
                        <button 
                            onClick={() => router.back()} 
                            className="bg-gray-500 text-white font-bold py-2 px-4 rounded hover:bg-gray-600"
                        >
                            &larr; Back to Blog Posts
                        </button>
                        {/* Sample URL button removed */}
                        
                        {/* MODIFIED LINE: Changed href to /web-reader-blog and updated text */}
                      {post.contentEpubUrl && <Link href={`/adminDashboard/blog/web-reader-blog?url=${encodeURIComponent(post.contentEpubUrl)}`} className="bg-green-500 text-white font-bold py-2 px-4 rounded hover:bg-green-600">Read Post</Link>}
                    </div>
                </div>
            </div>
        </div>
    </div>
  );
}