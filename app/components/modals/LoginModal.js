// app/components/modals/LoginModal.js
"use client";

import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../context/ModalContext';
import { toast } from 'react-hot-toast';

export default function LoginModal() {
  const { modalType, closeModal, openModal } = useModal();
  const { login } = useAuth();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (modalType !== 'login') return null;

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      toast.success('Login successful!');
      closeModal();
    } catch (err) {
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        setError('ভুল ইমেইল বা পাসওয়ার্ড। অনুগ্রহ করে আবার চেষ্টা করুন।');
      } else {
        setError('একটি অপ্রত্যাশিত ত্রুটি ঘটেছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।');
      }
    } finally {
      setLoading(false);
    }
  };

  const switchToRegister = () => {
    closeModal();
    openModal('register');
  };

  const openResetPasswordModal = () => {
    closeModal();
    openModal('resetPassword');
  };

  return (
    <div onClick={closeModal} className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-stone-200">
          <h2 className="font-serif text-2xl font-semibold text-stone-800">🔐 লগইন করুন</h2>
          <button onClick={closeModal} className="text-stone-400 hover:text-stone-800 transition-colors">
            <i className="fas fa-times text-2xl"></i>
          </button>
        </div>
        
        <form onSubmit={handleLogin} className="p-6 space-y-4">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ইমেইল" className="w-full p-3 border rounded-md" required />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="পাসওয়ার্ড" className="w-full p-3 border rounded-md" required />
          
          {error && <p className="text-red-500 text-sm text-center font-semibold">{error}</p>}

          <div className="text-right text-sm">
            <button type="button" onClick={openResetPasswordModal} className="text-orange-600 hover:underline font-semibold">
              পাসওয়ার্ড ভুলে গেছেন?
            </button>
          </div>

          <button type="submit" disabled={loading} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-lg disabled:bg-stone-400">
            {loading ? 'লগইন করা হচ্ছে...' : 'লগইন'}
          </button>

          <p className="text-center text-sm">
            অ্যাকাউন্ট নেই?{' '}
            <button type="button" onClick={switchToRegister} className="text-orange-600 hover:underline font-semibold">
              এখানে রেজিস্টার করুন।
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}