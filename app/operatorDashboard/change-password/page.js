// app/adminDashboard/change-password/page.js
"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import firebase from 'firebase/compat/app';
import { useRouter } from 'next/navigation';

export default function ChangePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [status, setStatus] = useState({ message: '', type: '' }); // type can be 'error' or 'success'
  const [strength, setStrength] = useState({ text: '', className: '' });

  const { user, logout } = useAuth();
  const router = useRouter();

  // Effect to calculate and display password strength
  useEffect(() => {
    if (!newPassword) {
      setStrength({ text: '', className: '' });
      return;
    }
    let score = 0;
    if (newPassword.length >= 8) score++;
    if (/[A-Z]/.test(newPassword)) score++;
    if (/[0-9]/.test(newPassword)) score++;
    if (/[^A-Za-z0-9]/.test(newPassword)) score++;

    if (score <= 1) setStrength({ text: 'Weak', className: 'text-red-500' });
    else if (score <= 3) setStrength({ text: 'Medium', className: 'text-orange-500' });
    else setStrength({ text: 'Strong', className: 'text-green-500' });
  }, [newPassword]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ message: '', type: '' });

    if (newPassword !== confirmPassword) {
      return setStatus({ message: 'New passwords do not match.', type: 'error' });
    }
    if (!user) {
      return setStatus({ message: 'You are not logged in.', type: 'error' });
    }

    // Re-authenticate the user for this sensitive operation
    const credential = firebase.auth.EmailAuthProvider.credential(user.email, currentPassword);

    try {
      await firebase.auth().currentUser.reauthenticateWithCredential(credential);
      // If re-authentication is successful, update the password
      await firebase.auth().currentUser.updatePassword(newPassword);
      
      setStatus({ message: 'Password updated successfully! Logging you out...', type: 'success' });
      
      // Log out and redirect after a short delay
      setTimeout(() => {
        logout();
        router.push('/');
      }, 2000);

    } catch (error) {
      console.error("Password change error:", error);
      setStatus({ message: error.message, type: 'error' });
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">🔒 Change Password</h1>
      <div className="bg-white p-8 rounded-lg shadow-md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-medium mb-1">Current Password</label>
            <input 
              type="password" 
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full p-2 border rounded-md"
              required 
            />
          </div>
          <div>
            <label className="block font-medium mb-1">New Password</label>
            <input 
              type="password" 
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full p-2 border rounded-md"
              required 
            />
            {strength.text && <div className={`text-sm mt-1 font-semibold ${strength.className}`}>{strength.text}</div>}
          </div>
          <div>
            <label className="block font-medium mb-1">Confirm New Password</label>
            <input 
              type="password" 
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full p-2 border rounded-md"
              required 
            />
          </div>
          <button type="submit" className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-md">
            Update Password
          </button>
        </form>
        {status.message && (
          <div className={`mt-4 p-3 rounded-md text-center ${status.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
            {status.message}
          </div>
        )}
      </div>
    </div>
  );
}