// app/adminDashboard/enquiry/page.js
"use client";

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Head from 'next/head'; 
import { db, firebase } from '../../../firebase/config'; 
import { format } from 'date-fns';

export default function EnquiryPage() {
  // --- State Management ---
  const [activeTab, setActiveTab] = useState('general'); // 'general' or 'book'
  const [generalEnquiries, setGeneralEnquiries] = useState([]);
  const [bookEnquiries, setBookEnquiries] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showUnresponded, setShowUnresponded] = useState(true); 
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState(null); 

  // --- Data Fetching: General Enquiries ---
  useEffect(() => {
    const unsub = db.collection('enquiries').orderBy('date', 'desc').onSnapshot(snap => {
      const data = snap.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        date: doc.data().date?.toDate ? doc.data().date.toDate() : null, 
      })).filter(e => e.date !== null);
      setGeneralEnquiries(data);
      setLoading(false);
    }, (err) => { console.error(err); setLoading(false); });

    return () => unsub();
  }, []);

  // --- Data Fetching: Book Enquiries (New Collection) ---
  useEffect(() => {
    const unsub = db.collection('book_enquiries').orderBy('createdAt', 'desc').onSnapshot(snap => {
      const data = snap.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        // Map 'createdAt' to 'date' so the table sort works for both
        date: doc.data().createdAt?.toDate ? doc.data().createdAt.toDate() : null, 
      }));
      setBookEnquiries(data);
    });
    return () => unsub();
  }, []);

  // --- Filter and Sort Logic ---
  const filteredData = useMemo(() => {
    let list = activeTab === 'general' ? generalEnquiries : bookEnquiries;

    // 1. Filter by Status (Pending/Responded)
    // General uses 'responded' (bool), Book uses 'status' (string 'pending')
    if (showUnresponded) {
      list = list.filter(e => activeTab === 'general' ? !e.responded : e.status === 'pending');
    }

    // 2. Filter by Search Term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      list = list.filter(e => 
        e.name?.toLowerCase().includes(term) ||
        e.phone?.toLowerCase().includes(term) ||
        e.bookName?.toLowerCase().includes(term) ||
        e.author?.toLowerCase().includes(term) ||
        e.subject?.toLowerCase().includes(term)
      );
    }
    
    return list.sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0));
  }, [generalEnquiries, bookEnquiries, searchTerm, showUnresponded, activeTab]);


  // --- Action Handlers ---
  const handleMarkAsResponded = useCallback(async (id) => {
    const collectionName = activeTab === 'general' ? 'enquiries' : 'book_enquiries';
    const updatePayload = activeTab === 'general' 
      ? { responded: true, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }
      : { status: 'responded', updatedAt: firebase.firestore.FieldValue.serverTimestamp() };

    if (window.confirm("Mark this as 'Responded'?")) {
      try {
        await db.collection(collectionName).doc(id).update(updatePayload);
        alert('Status updated!');
      } catch (error) {
        alert('Update failed.');
      }
    }
  }, [activeTab]);

  const handleDelete = useCallback(async (item) => {
    const collectionName = activeTab === 'general' ? 'enquiries' : 'book_enquiries';
    if (window.confirm(`Delete enquiry from ${item.name}?`)) {
      try {
        await db.collection(collectionName).doc(item.id).delete();
        alert("Deleted successfully.");
        if (currentView?.id === item.id) setCurrentView(null); 
      } catch (error) {
        alert("Delete failed.");
      }
    }
  }, [currentView, activeTab]);


  // --- Renderer Components ---
  const StatusPill = ({ item }) => {
    const isResponded = activeTab === 'general' ? item.responded : item.status !== 'pending';
    return (
      <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
        isResponded ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
      }`}>
        {isResponded ? 'Responded' : 'Pending'}
      </span>
    );
  };

  const EnquiryDetailView = ({ enquiry, onClose }) => (
    <div className="fixed inset-0 bg-stone-900 bg-opacity-75 z-50 flex justify-center items-center p-4">
      <div className="bg-white rounded-lg shadow-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-stone-500 hover:text-stone-800 text-2xl">&times;</button>
        <h3 className="text-2xl font-bold text-stone-800 mb-4 border-b pb-2">
          {activeTab === 'general' ? 'General Enquiry' : 'Book Request Detail'}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <p><strong>Sender:</strong> {enquiry.name}</p>
          <p><strong>Phone/Email:</strong> {enquiry.phone || enquiry.email || 'N/A'}</p>
          <p><strong>Date:</strong> {enquiry.date ? format(enquiry.date, 'MMM dd, yyyy - hh:mm a') : 'N/A'}</p>
          <p><strong>Status:</strong> <StatusPill item={enquiry} /></p>
          {activeTab === 'book' && (
            <>
              <p className="col-span-2 bg-blue-50 p-2 rounded"><strong>Book Name:</strong> {enquiry.bookName}</p>
              <p className="col-span-2 bg-blue-50 p-2 rounded"><strong>Author:</strong> {enquiry.author}</p>
            </>
          )}
        </div>
        
        {activeTab === 'general' && (
          <div className="bg-stone-50 p-4 rounded-md border border-stone-200">
            <h4 className="font-semibold text-stone-700 mb-2">Message:</h4>
            <p className="whitespace-pre-wrap text-stone-600">{enquiry.message}</p>
          </div>
        )}

        <div className="mt-6 flex justify-end space-x-3 border-t pt-4">
          <button onClick={() => handleDelete(enquiry)} className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-md text-sm">
            <i className="fas fa-trash-alt mr-2"></i>Delete
          </button>
          {(activeTab === 'general' ? !enquiry.responded : enquiry.status === 'pending') && (
            <button onClick={() => handleMarkAsResponded(enquiry.id)} className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 px-4 rounded-md text-sm">
              <i className="fas fa-reply mr-2"></i>Mark as Responded
            </button>
          )}
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="container mx-auto p-4 text-center mt-20">
        <i className="fas fa-spinner fa-spin text-4xl text-orange-500"></i>
        <p className="mt-2 text-stone-600">Loading...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <Head><title>Enquiry Management</title></Head>
      
      <h1 className="text-3xl font-bold mb-6 text-stone-800">✉️ Customer Interaction Center</h1>

      {/* Tabs System */}
      <div className="flex space-x-4 mb-6 border-b border-stone-200">
        <button 
          onClick={() => setActiveTab('general')}
          className={`pb-2 px-4 font-bold transition-all ${activeTab === 'general' ? 'border-b-4 border-orange-500 text-orange-600' : 'text-stone-400'}`}
        >
          General Enquiries ({generalEnquiries.filter(e => !e.responded).length} Pending)
        </button>
        <button 
          onClick={() => setActiveTab('book')}
          className={`pb-2 px-4 font-bold transition-all ${activeTab === 'book' ? 'border-b-4 border-blue-500 text-blue-600' : 'text-stone-400'}`}
        >
          Book Requests ({bookEnquiries.filter(e => e.status === 'pending').length} New)
        </button>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md mb-8">
        <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
          <input 
            type="text" 
            value={searchTerm} 
            onChange={e => setSearchTerm(e.target.value)} 
            placeholder={`🔍 Search by ${activeTab === 'general' ? 'sender or subject' : 'book, author or phone'}...`} 
            className="w-full md:max-w-md p-3 border rounded-lg shadow-sm focus:ring-orange-500 outline-none"
          />

          <button
            onClick={() => setShowUnresponded(!showUnresponded)}
            className={`px-5 py-2 font-semibold rounded-lg transition-colors shadow-md text-white ${showUnresponded ? 'bg-red-500' : 'bg-green-500'}`}
          >
            {showUnresponded ? 'Show All' : 'Show Pending Only'}
          </button>
        </div>

        <div className="overflow-x-auto shadow-lg rounded-lg border border-stone-200">
          <table className="min-w-full divide-y divide-stone-200">
            <thead className="bg-stone-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase">Sender</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase">
                  {activeTab === 'general' ? 'Subject' : 'Requested Book'}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-stone-500 uppercase">Action</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-stone-100">
              {filteredData.length === 0 ? (
                <tr><td colSpan="5" className="px-6 py-8 text-center text-stone-500 italic">No entries match your filters.</td></tr>
              ) : (
                filteredData.map((item) => (
                  <tr key={item.id} className="hover:bg-stone-50 cursor-pointer" onClick={() => setCurrentView(item)}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-stone-700">
                      {item.date ? format(item.date, 'MMM dd, yyyy') : 'N/A'}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-stone-900">{item.name}</div>
                      <div className="text-xs text-stone-500">{item.email || item.phone}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-stone-700 truncate max-w-xs">
                      {activeTab === 'general' ? (
                        <span className="font-semibold">{item.subject}</span>
                      ) : (
                        <div>
                          <p className="font-bold text-blue-600">{item.bookName}</p>
                          <p className="text-xs italic text-stone-500">by {item.author}</p>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4"><StatusPill item={item} /></td>
                    <td className="px-6 py-4 text-right space-x-2">
                        <button className="text-blue-600 border border-blue-600 px-3 py-1 rounded text-xs">VIEW</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {currentView && <EnquiryDetailView enquiry={currentView} onClose={() => setCurrentView(null)} />}
    </div>
  );
}