"use client";

import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../context/ModalContext';
import { toast } from 'react-hot-toast';

export default function RegisterModal() {
  // ✅ FIXED: Removed the trailing underscore
  const { modalType, closeModal, openModal } = useModal();
  // ✅ FIXED: Removed the trailing underscore
  const { signup } = useAuth();
  
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (modalType !== 'register') return null;

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Call the signup function from AuthContext with all the fields
      await signup(email, password, name, phone, address);
      toast.success('রেজিস্ট্রেশন সফল হয়েছে! আপনি এখন লগইন করেছেন।');
      closeModal();
    } catch (err) {
      setError(err.message || 'রেজিস্টার করতে ব্যর্থ হয়েছে। আবার চেষ্টা করুন.');
      toast.error(err.message || 'রেজিস্ট্রেশন ব্যর্থ হয়েছে।');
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
          <h2 className="font-serif text-2xl font-semibold text-stone-800">📝 রেজিস্ট্রেশন</h2>
          <button onClick={closeModal} className="text-stone-400 hover:text-stone-800 transition-colors">
            <i className="fas fa-times text-2xl"></i>
          </button>
        </div>
        
        <form onSubmit={handleRegister} className="p-6 space-y-4">
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="নাম" className="w-full p-3 border rounded-md" required />
          <textarea value={address} onChange={(e) => setAddress(e.target.value)} placeholder="ঠিকানা" className="w-full p-3 border rounded-md" rows="2" required></textarea>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ইমেইল" className="w-full p-3 border rounded-md" required />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="পাসওয়ার্ড" className="w-full p-3 border rounded-md" required />
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="মোবাইল" className="w-full p-3 border rounded-md" required />
          
          {error && <p className="text-red-500 text-sm text-center">{error}</p>}

          <button type="submit" disabled={loading} className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-lg disabled:bg-stone-400">
            {loading ? 'রেজিস্টার করা হচ্ছে...' : 'রেজিস্টার'}
          </button>

          <p className="text-center text-sm">
            ইতিমধ্যে একটি অ্যাকাউন্ট আছে?{' '}
            <button type="button" onClick={switchToLogin} className="text-orange-600 hover:underline font-semibold">
              এখানে লগইন করুন।
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}

