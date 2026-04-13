// app/components/SendEnquiryButton.js
'use client'; 

import React, { useState } from 'react';
import { db, firebase } from '../../firebase/config'; 
import { sendEmail } from './lib/email'; 

const LABELS = {
  bn: {
    button: "অনুসন্ধান পাঠান",
    modalTitle: "বইটির জন্য অনুসন্ধান:",
    namePlaceholder: "আপনার নাম",
    phonePlaceholder: "ফোন নম্বর",
    messagePlaceholder: "আপনার বার্তা",
    cancel: "বাতিল করুন",
    send: "পাঠান",
    sending: "পাঠানো হচ্ছে...",
    successAlert: "আপনার অনুসন্ধান সফলভাবে পাঠানো হয়েছে। আমাদের প্রতিনিধি শীঘ্রই আপনার সাথে যোগাযোগ করবেন।",
    errorAlert: "অনুসন্ধান পাঠাতে ব্যর্থ। আবার চেষ্টা করুন।",
    requiredAlert: "অনুগ্রহ করে সব ঘর পূরণ করুন."
  },
  en: {
    button: "Send Enquiry",
    modalTitle: "Enquiry for:",
    namePlaceholder: "Your Name",
    phonePlaceholder: "Phone Number",
    messagePlaceholder: "Your Message",
    cancel: "Cancel",
    send: "Send",
    sending: "Sending...",
    successAlert: "Your enquiry has been sent successfully. Our representative will contact you soon.",
    errorAlert: "Failed to send enquiry. Please try again.",
    requiredAlert: "Please fill in all fields."
  }
};

export default function SendEnquiryButton({ bookId, bookName, lang = 'bn' }) {
  const L = LABELS[lang] || LABELS.bn; // Fallback to Bengali if lang is missing
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !phone || !message) {
      alert(L.requiredAlert);
      return;
    }

    setIsSubmitting(true);
    try {
      const dataToSave = {
          name,
          phone,
          message,
          subject: `Enquiry about: ${bookName}`,
          bookId,
          bookName,
          date: firebase.firestore.FieldValue.serverTimestamp(), 
          responded: false,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      };

      await db.collection('enquiries').add(dataToSave);

      const emailSubject = `Specific Book Enquiry: ${bookName}`;
      const emailBody = `<h2>New Enquiry</h2><p>Book: ${bookName}</p><p>Customer: ${name}</p><p>Phone: ${phone}</p><p>Message: ${message}</p>`;

      await sendEmail('montaj.publisher@gmail.com', emailSubject, emailBody);
      
      alert(L.successAlert);
      setIsOpen(false);
      setName(''); setPhone(''); setMessage('');
    } catch (error) {
      console.error('Error:', error);
      alert(L.errorAlert);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-8 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg"
      >
        <i className="fas fa-paper-plane mr-2"></i>
        {L.button}
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-stone-900 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-8 rounded-lg shadow-xl max-w-md w-full">
            <h3 className="text-2xl font-bold mb-4">{L.modalTitle} {bookName}</h3>
            <form onSubmit={handleSubmit}>
              <input type="text" placeholder={L.namePlaceholder} value={name} onChange={(e) => setName(e.target.value)} required className="w-full p-2 border rounded mb-3" />
              <input type="tel" placeholder={L.phonePlaceholder} value={phone} onChange={(e) => setPhone(e.target.value)} required className="w-full p-2 border rounded mb-3" />
              <textarea placeholder={L.messagePlaceholder} value={message} onChange={(e) => setMessage(e.target.value)} rows="4" required className="w-full p-2 border rounded mb-4"></textarea>

              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setIsOpen(false)} className="py-2 px-4 border rounded hover:bg-stone-50">{L.cancel}</button>
                <button type="submit" disabled={isSubmitting} className="py-2 px-4 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50">
                  {isSubmitting ? L.sending : L.send}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}