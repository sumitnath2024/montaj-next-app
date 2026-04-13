// components/EnquirySection.js
"use client";
import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-hot-toast';
import { db } from '../../../firebase/config'; 
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { sendEmail } from '../lib/email'; 

export default function EnquirySection() {
  const [isLoading, setIsLoading] = useState(false);
  const sectionRef = useRef(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    bookName: '',
    author: ''
  });

  // Listen for the "no results" event to scroll the user here
  useEffect(() => {
    const handleNoResults = () => {
      sectionRef.current?.scrollIntoView({ behavior: 'smooth' });
      toast("আপনার কাঙ্ক্ষিত বইটি খুঁজে না পেলে নিচের ফর্মটি পূরণ করে আমাদের কাছে অনুসন্ধান পাঠান।", { icon: '📚' });
    };

    window.addEventListener('search-no-results', handleNoResults);
    return () => window.removeEventListener('search-no-results', handleNoResults);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const enquiriesRef = collection(db, 'book_enquiries');
      await addDoc(enquiriesRef, {
        ...formData,
        status: 'pending',
        createdAt: serverTimestamp()
      });

      const subject = `New Book Enquiry: ${formData.bookName || 'Unknown Book'}`;
      const emailTemplate = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; padding: 20px; border: 1px solid #eee;">
          <h2 style="color: #2563eb;">New Book Enquiry Received</h2>
          <p><strong>Name:</strong> ${formData.name || 'Not Provided'}</p>
          <p><strong>Phone:</strong> ${formData.phone}</p>
          <p><strong>Book:</strong> ${formData.bookName || 'Not Specified'}</p>
          <p><strong>Author:</strong> ${formData.author || 'Not Specified'}</p>
        </div>
      `;

      await sendEmail('montaj.publisher@gmail.com', subject, emailTemplate);

      toast.success("আপনার অনুরোধটি সফলভাবে জমা দেওয়া হয়েছে!");
      setFormData({ name: '', phone: '', bookName: '', author: '' });
    } catch (error) {
      console.error("Submission failed:", error);
      toast.error("দুঃখিত, পুনরায় চেষ্টা করুন।");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section ref={sectionRef} className="bg-stone-100 py-16 px-4 border-t border-stone-200">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col md:flex-row">
        
        {/* Left Side: Information */}
        <div className="bg-blue-600 text-white p-8 md:w-1/3 flex flex-col justify-center">
          <h2 className="text-2xl font-bold mb-4">আপনার পছন্দের বইটি খুঁজে পাচ্ছেন না?</h2>
          <p className="text-blue-100 text-sm leading-relaxed">
            আপনার পছন্দের বইটি খুঁজে না পেলে এখানে আমাদের জানান। আমরা শীঘ্রই আপনার সাথে যোগাযোগ করব।
          </p>
          <div className="mt-8 flex items-center gap-3">
             <i className="fas fa-book-open text-3xl opacity-50"></i>
             <div className="h-1 w-12 bg-orange-400"></div>
          </div>
        </div>

        {/* Right Side: Form */}
        <div className="p-8 md:w-2/3">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-600">নাম</label>
              <input 
                type="text" 
                placeholder="নাম লিখুন" 
                className="w-full border border-stone-200 p-3 rounded-lg outline-none focus:border-blue-500 bg-stone-50"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-600">ফোন নম্বর *</label>
              <input 
                type="tel" 
                required 
                placeholder="XXXXXXXXXXX" 
                className="w-full border border-blue-200 p-3 rounded-lg outline-none focus:border-blue-500 shadow-sm"
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-600">বইয়ের নাম</label>
              <input 
                type="text" 
                placeholder="বইয়ের নাম লিখুন" 
                className="w-full border border-stone-200 p-3 rounded-lg outline-none focus:border-blue-500 bg-stone-50"
                value={formData.bookName}
                onChange={(e) => setFormData({...formData, bookName: e.target.value})}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-stone-600">লেখকের নাম</label>
              <input 
                type="text" 
                placeholder="লেখকের নাম লিখুন" 
                className="w-full border border-stone-200 p-3 rounded-lg outline-none focus:border-blue-500 bg-stone-50"
                value={formData.author}
                onChange={(e) => setFormData({...formData, author: e.target.value})}
              />
            </div>
            
            <button 
              type="submit" 
              disabled={isLoading} 
              className="sm:col-span-2 mt-2 w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-bold transition-all shadow-lg flex items-center justify-center gap-2 disabled:bg-blue-300"
            >
              {isLoading ? (
                <>
                  <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span>
                  <span>প্রসেস হচ্ছে...</span>
                </>
              ) : (
                <>
                  <i className="fas fa-paper-plane"></i>
                  <span>অনুরোধ পাঠান</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}