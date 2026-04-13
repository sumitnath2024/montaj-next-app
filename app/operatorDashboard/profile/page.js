// app/admin/profile/page.js
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { auth, db, storage } from '../../../firebase/config'; // Assuming these are exported from your config

// Main component for the User Profile page
export default function ProfilePage() {
  // --- State Management ---
  const [profile, setProfile] = useState({
    shopName: '',
    fullName: '',
    email: '',
    phone: '',
    address: '',
    openingHours: '',
  });
  const [currentUser, setCurrentUser] = useState(null);
  const [photoURL, setPhotoURL] = useState('/img/avatar-placeholder.png'); // Default placeholder
  const [imageFile, setImageFile] = useState(null); // The new file to upload
  const [previewURL, setPreviewURL] = useState(''); // Local preview of the new file
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ message: '', type: '' }); // For success/error messages

  // --- Data Loading on Auth Change ---
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (user) {
        setCurrentUser(user);
        
        // Fetch user profile from Firestore
        const docRef = db.collection('users').doc(user.uid);
        const docSnap = await docRef.get();

        if (docSnap.exists) {
          const data = docSnap.data();
          setProfile({
            shopName: data.shopName || '',
            fullName: data.fullName || data.name || '', // Fallback to auth name
            email: user.email, // Always use auth email
            phone: data.phone || '',
            address: data.address || '',
            openingHours: data.openingHours || '',
          });
          if (data.photoURL) {
            setPhotoURL(data.photoURL);
          }
        } else {
            // Set defaults for a new profile
            setProfile(prev => ({ ...prev, email: user.email, fullName: user.displayName || '' }));
        }
      } else {
        // Handle user being logged out
        setCurrentUser(null);
      }
      setLoading(false);
    });

    // Cleanup subscription on component unmount
    return () => unsubscribe();
  }, []);
  
  // --- Event Handlers ---
  const handleInputChange = (e) => {
    const { id, value } = e.target;
    setProfile(prev => ({ ...prev, [id]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setPreviewURL(URL.createObjectURL(file));
    }
  };

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (!currentUser) {
      setStatus({ message: 'You must be logged in to save.', type: 'error' });
      return;
    }

    setSaving(true);
    setStatus({ message: 'Saving profile...', type: 'info' });

    try {
      let finalPhotoURL = photoURL;

      // 1. If a new image was selected, upload it to Storage
      if (imageFile) {
        const storageRef = storage.ref(`profile_images/${currentUser.uid}.jpg`);
        await storageRef.put(imageFile);
        finalPhotoURL = await storageRef.getDownloadURL();
        setPhotoURL(finalPhotoURL); // Update displayed image to the new one
      }
      
      // 2. Prepare data object for Firestore
      const profileData = {
        ...profile,
        photoURL: finalPhotoURL,
        updatedAt: new Date(),
      };
      
      // 3. Save the data to Firestore using set with merge
      await db.collection('users').doc(currentUser.uid).set(profileData, { merge: true });

      setStatus({ message: 'Profile saved successfully!', type: 'success' });
    } catch (err) {
      console.error("Error saving profile:", err);
      setStatus({ message: 'Failed to save profile. Please try again.', type: 'error' });
    } finally {
      setSaving(false);
      setImageFile(null); // Reset file input state
      setPreviewURL(''); // Clear local preview
    }
  }, [currentUser, profile, imageFile, photoURL]);

  if (loading) {
    return <div className="text-center p-10">Loading profile...</div>;
  }

  if (!currentUser) {
    return <div className="text-center p-10">Please log in to view your profile.</div>;
  }

  // --- JSX Rendering ---
  return (
    <div className="container mx-auto p-4 max-w-4xl">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">👤 My Profile</h1>
      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-md">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Image Upload Section */}
          <div className="md:col-span-1 flex flex-col items-center">
            <img 
              src={previewURL || photoURL} 
              alt="Profile" 
              className="w-36 h-36 object-cover rounded-full border-2 border-gray-300"
            />
            <label htmlFor="imageFile" className="mt-4 cursor-pointer bg-gray-200 hover:bg-gray-300 text-gray-800 text-sm font-semibold py-2 px-4 rounded">
              Change Picture
            </label>
            <input type="file" id="imageFile" accept="image/*" className="hidden" onChange={handleImageChange} />
          </div>

          {/* Form Fields Section */}
          <div className="md:col-span-2 space-y-4">
            <div>
              <label htmlFor="shopName" className="block text-sm font-medium text-gray-700">Shop Name</label>
              <input type="text" id="shopName" value={profile.shopName} onChange={handleInputChange} required className="mt-1 block w-full p-2 border border-gray-300 rounded-md"/>
            </div>
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-gray-700">Full Name</label>
              <input type="text" id="fullName" value={profile.fullName} onChange={handleInputChange} required className="mt-1 block w-full p-2 border border-gray-300 rounded-md"/>
            </div>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email</label>
              <input type="email" id="email" value={profile.email} readOnly className="mt-1 block w-full p-2 border border-gray-300 rounded-md bg-gray-100 cursor-not-allowed"/>
            </div>
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700">Phone</label>
              <input type="tel" id="phone" value={profile.phone} onChange={handleInputChange} className="mt-1 block w-full p-2 border border-gray-300 rounded-md"/>
            </div>
            <div>
              <label htmlFor="address" className="block text-sm font-medium text-gray-700">Address</label>
              <textarea id="address" value={profile.address} onChange={handleInputChange} rows="2" className="mt-1 block w-full p-2 border border-gray-300 rounded-md"></textarea>
            </div>
             <div>
              <label htmlFor="openingHours" className="block text-sm font-medium text-gray-700">Opening Hours</label>
              <input type="text" id="openingHours" value={profile.openingHours} onChange={handleInputChange} placeholder="e.g. Mon–Sun: 8 AM – 8 PM" className="mt-1 block w-full p-2 border border-gray-300 rounded-md"/>
            </div>
            <div className="flex items-center space-x-4">
              <button type="submit" disabled={saving} className="font-bold py-2 px-6 rounded text-white bg-green-600 hover:bg-green-700 disabled:bg-green-300">
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
              {status.message && (
                <div className={`text-sm ${status.type === 'success' ? 'text-green-600' : status.type === 'error' ? 'text-red-600' : 'text-gray-600'}`}>
                  {status.message}
                </div>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}