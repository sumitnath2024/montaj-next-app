"use client";

import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../context/ModalContext';
import { toast } from 'react-hot-toast';

export default function ResetPasswordModal() {
  const { modalType, closeModal, openModal } = useModal();
  const { resetPassword } = useAuth();
  
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (modalType !== 'resetPassword') return null;

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await resetPassword(email);
      toast.success('আপনার ইমেলে একটি পাসওয়ার্ড রিসেট লিঙ্ক পাঠানো হয়েছে।');
      closeModal();
    } catch (err) {
      setError(err.message || 'রিসেট ইমেল পাঠাতে ব্যর্থ হয়েছে। আবার চেষ্টা করুন.');
      toast.error(err.message || 'রিসেট ইমেল পাঠাতে ব্যর্থ হয়েছে।');
    } finally {
      setLoading(false);
    }
  };
  
  const switchToLogin = () => {
    closeModal();
    openModal('login');
  };

  return (
    <div onClick={closeModal} className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-stone-200">
          <h2 className="font-serif text-2xl font-semibold text-stone-800">পাসওয়ার্ড রিসেট করুন</h2>
          <button onClick={closeModal} className="text-stone-400 hover:text-stone-800 transition-colors">
            <i className="fas fa-times text-2xl"></i>
          </button>
        </div>
        
        <form onSubmit={handleResetPassword} className="p-6 space-y-4">
          <p className="text-sm text-stone-600">আপনার ইমেল ঠিকানা লিখুন এবং আমরা আপনাকে আপনার পাসওয়ার্ড রিসেট করার জন্য একটি লিঙ্ক পাঠাব।</p>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="আপনার ইমেল ঠিকানা" className="w-full p-3 border rounded-md" required />
          
          {error && <p className="text-red-500 text-sm text-center">{error}</p>}

          <button type="submit" disabled={loading} className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-lg disabled:bg-stone-400">
            {loading ? 'পাঠানো হচ্ছে...' : 'রিসেট লিঙ্ক পাঠান'}
          </button>

          <p className="text-center text-sm">
            আপনার পাসওয়ার্ড মনে পড়েছে?{' '}
            <button type="button" onClick={switchToLogin} className="text-orange-600 hover:underline font-semibold">
              এখানে লগইন করুন।
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}

