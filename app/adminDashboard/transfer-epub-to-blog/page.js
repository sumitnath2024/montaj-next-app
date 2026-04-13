// app/adminDashboard/transfer-epub-to-blog/page.js
"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
// Import storage along with db
import { db, storage } from '../../../firebase/config';
import firebase from 'firebase/compat/app'; // Required for Timestamp
import Select from 'react-select';

/**
 * NEW HELPER FUNCTION
 * Safely copies a file in Firebase Storage by downloading it and re-uploading it
 * to a new path. This creates a new, independent file.
 * @param {string} originalUrl - The httpS download URL of the original file.
 * @param {string} newPath - The full path in Storage for the new file (e.g., 'blog_featured_images/newId.jpg')
 * @returns {Promise<string|null>} - The new download URL, or null if it fails.
 */
const copyFileInStorage = async (originalUrl, newPath) => {
  if (!originalUrl) {
    console.log("Skipping file copy, original URL is missing.");
    return null;
  }

  try {
    // 1. Fetch the original file as a Blob
    const response = await fetch(originalUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch file: ${response.statusText}`);
    }
    const blob = await response.blob();

    // 2. Get a reference to the new file path
    const storageRef = storage.ref(newPath);

    // 3. Upload the Blob to the new path
    const uploadTask = await storageRef.put(blob);

    // 4. Get the download URL for the *new* file
    const newDownloadUrl = await uploadTask.ref.getDownloadURL();
    
    return newDownloadUrl;

  } catch (error) {
    console.error(`File copy failed for: ${originalUrl}`, error);
    return null; // Don't block the whole batch if one file fails
  }
};


export default function TransferEpubToBlogPage() {
  const [epubs, setEpubs] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [transferableEpubs, setTransferableEpubs] = useState([]);
  const [categories, setCategories] = useState([]);
  
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedEpubs, setSelectedEpubs] = useState({}); // { [epubId]: boolean }
  
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState('');
  
  // 1. Fetch all required data on load (No change)
  useEffect(() => {
    setLoading(true);

    const fetchEpubs = db.collection('epub_library').orderBy('name').get();
    const fetchBlogs = db.collection('blog_posts').get();

    // Fetch Blog Categories (same logic as your blog page)
    const fetchCategories = async () => {
      try {
        const mainCategoryDocId = "Xajb7juhffajKxt7A0JY"; // From your blog code
        const subCatSnap = await db.collection('categories')
                                   .doc(mainCategoryDocId)
                                   .collection('subcategories')
                                   .orderBy('name')
                                   .get();
        const catData = subCatSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        return catData.map(c => ({ value: c.id, label: c.name })); // Format for react-select
      } catch (error) {
        console.error("Error fetching categories:", error);
        return [];
      }
    };

    Promise.all([fetchEpubs, fetchBlogs, fetchCategories()])
      .then(([epubSnap, blogSnap, catData]) => {
        const epubData = epubSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const blogData = blogSnap.docs.map(doc => doc.data());
        
        setEpubs(epubData);
        setBlogs(blogData);
        setCategories(catData);
      })
      .catch(err => {
        console.error("Error fetching data:", err);
        setFeedback("❌ Error loading data. Check console.");
      })
      .finally(() => setLoading(false));

  }, []);

  // 2. Filter EPUBs (No change)
  useEffect(() => {
    const blogTitles = new Set(blogs.map(b => b.etitle));
    const transferable = epubs.filter(epub => !blogTitles.has(epub.name));
    setTransferableEpubs(transferable);
  }, [epubs, blogs]);

  // 3. Handle checkbox changes (No change)
  const handleSelectEpub = (epubId) => {
    setSelectedEpubs(prev => ({
      ...prev,
      [epubId]: !prev[epubId]
    }));
  };

  const getSelectedCount = () => {
    return Object.values(selectedEpubs).filter(Boolean).length;
  };

  // 4. The main transfer function (HEAVILY MODIFIED)
  const handleTransfer = async () => {
    if (!selectedCategory) {
      alert("Please select a default category to assign to the new blog posts.");
      return;
    }

    const epubIdsToTransfer = Object.keys(selectedEpubs).filter(id => selectedEpubs[id]);
    if (epubIdsToTransfer.length === 0) {
      alert("Please select at least one EPUB to transfer.");
      return;
    }

    setLoading(true);
    setFeedback('Starting transfer... Please do not close this tab.');

    const epubsToProcess = epubs.filter(e => epubIdsToTransfer.includes(e.id));
    const batch = db.batch();
    const serverTimestamp = firebase.firestore.FieldValue.serverTimestamp();
    let transferCount = 0;
    let errorCount = 0;

    // Use a for...of loop to allow for 'await' inside
    for (const epub of epubsToProcess) {
      transferCount++;
      const progress = `[${transferCount}/${epubsToProcess.length}]`;
      setFeedback(`🔄 ${progress} Processing: ${epub.name}...`);

      // Generate the new Blog Post ID *before* uploading files
      const newBlogRef = db.collection('blog_posts').doc();
      const newBlogId = newBlogRef.id;

      let newFeaturedImageUrl = null;
      let newContentEpubUrl = null;

      // === 1. Copy Cover Image ===
      // (Maps epub.coverUrl -> blog.featuredImageUrl)
      try {
        if (epub.coverUrl) {
          setFeedback(`🔄 ${progress} Copying cover image for ${epub.name}...`);
          const newCoverPath = `blog_featured_images/${newBlogId}_featured_image`;
          newFeaturedImageUrl = await copyFileInStorage(epub.coverUrl, newCoverPath);
        }
      } catch (err) {
        console.error(`Failed to copy cover image for ${epub.name}:`, err);
        errorCount++;
      }

      // === 2. Copy EPUB Content File ===
      // (Maps epub.fullUrl -> blog.contentEpubUrl)
      // **ASSUMPTION**: The field in your 'epub_library' is 'fullUrl'
      try {
        if (epub.fullUrl) {
          setFeedback(`🔄 ${progress} Copying EPUB file for ${epub.name}... (This may take a moment)`);
          const newEpubPath = `blog_content_epubs/${newBlogId}_content.epub`;
          newContentEpubUrl = await copyFileInStorage(epub.fullUrl, newEpubPath);
        } else {
          console.warn(`EPUB ${epub.name} has no 'fullUrl' field to copy.`);
        }
      } catch (err) {
        console.error(`Failed to copy EPUB file for ${epub.name}:`, err);
        errorCount++;
      }
      
      // === 3. Prepare new Blog Post metadata ===
      const newBlogData = {
        // Mapped fields
        title: epub.name || '',
        etitle: epub.name || '',
        authorName: epub.author || '',
        eauthorName: epub.author || '',
        excerpt: epub.description || '',
        publishingDate: epub.publishingDate || null,
        accessModel: epub.accessModel === 'paid' ? 'subscription' : 'free',
        
        // Required fields for blogs
        category: selectedCategory.value,
        isFeatured: false,

        // CRITICAL: Use the NEW, copied file URLs
        featuredImageUrl: newFeaturedImageUrl, // (Will be null if copy failed or no original)
        contentEpubUrl: newContentEpubUrl, // (Will be null if copy failed or no original)

        // Timestamps
        createdAt: serverTimestamp,
        updatedAt: serverTimestamp,
      };

      // Add this new blog post to the batch
      batch.set(newBlogRef, newBlogData);
    }

    // === 4. Commit the batch ===
    try {
      setFeedback('Saving all new blog posts... Almost done.');
      await batch.commit();

      let finalMessage = `✅ Successfully transferred ${transferCount - errorCount} EPUBs to Blog Posts.`;
      if (errorCount > 0) {
        finalMessage += ` (${errorCount} items had file copy errors. Check console for details. You may need to edit them manually.)`;
      }
      setFeedback(finalMessage);
      
      // Trigger a re-fetch to update the list
      const blogSnap = await db.collection('blog_posts').get();
      setBlogs(blogSnap.docs.map(doc => doc.data()));
      setSelectedEpubs({});

    } catch (err) {
      console.error("Error committing batch transfer:", err);
      setFeedback("❌ An error occurred during the final save. Some items may not have transferred. See console.");
    } finally {
      setLoading(false);
    }
  };

  // The return (JSX) part of the component is unchanged.
  return (
    <div className="container mx-auto p-4">
      {loading && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center">
			<div className="flex flex-col items-center">
              <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-orange-500"></div>
              <p className="text-white text-lg font-semibold mt-4 bg-black/50 p-2 rounded">
                {feedback || 'Loading...'}
              </p> {/* <-- THIS IS THE FIX */}
            </div>
          </div>
        )}
      
      <h1 className="text-3xl font-bold mb-6">🔄 Transfer EPUBs to Blog Posts</h1>
      
      <div className="bg-white p-6 rounded-lg shadow-md mb-8">
        <p className="text-gray-700 mb-4">
          This page copies items from the **EPUB Library** into **Blog Posts**.
          It will only show EPUBs that do not already have a matching blog post (based on name).
        </p>
        <p className="text-red-600 font-semibold bg-red-50 p-3 rounded-md mb-4">
          ⚠️ **Important:** This tool now copies all files. This process is **slow**.
          Please transfer in small batches (5-10 at a time) and **do not close this page** until it is finished.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div>
            <label htmlFor="category" className="block text-sm font-medium text-gray-700">
              <span className="text-red-500">*</span> Default Category
            </label>
            <Select
              instanceId="category-select"
              options={categories}
              value={selectedCategory}
              onChange={setSelectedCategory}
              placeholder="Select a category to assign..."
              className="mt-1"
              classNamePrefix="react-select"
            />
          </div>
          <button
            onClick={handleTransfer}
            disabled={!selectedCategory || getSelectedCount() === 0 || loading}
            className="w-full md:w-auto bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 px-6 rounded shadow disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {loading ? 'Transferring...' : `Transfer ${getSelectedCount()} Selected EPUBs`}
          </button>
        </div>
        {feedback && !loading && ( // Only show this feedback if not loading
          <p className={`mt-4 text-sm ${feedback.startsWith('✅') ? 'text-green-600' : 'text-red-600'}`}>
            {feedback}
          </p>
        )}
      </div>

      {/* List of Transferable EPUBs */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold mb-4">Available EPUBs to Transfer</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Select</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cover</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Author</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {transferableEpubs.length > 0 ? transferableEpubs.map(epub => (
                <tr key={epub.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <input
                      type="checkbox"
                      className="h-5 w-5 rounded"
                      checked={!!selectedEpubs[epub.id]}
                      onChange={() => handleSelectEpub(epub.id)}
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <img 
                      src={epub.coverUrl || 'https://via.placeholder.com/100x150.png?text=No+Image'} 
                      alt={epub.name} 
                      className="h-16 w-12 object-contain rounded bg-gray-100"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{epub.name}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-600">{epub.author || 'N/A'}</div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="4" className="px-6 py-12 text-center text-gray-500">
                    {loading ? 'Loading...' : '🎉 All EPUBs have been transferred!'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}