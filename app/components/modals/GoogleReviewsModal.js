// app/components/modals/GoogleReviewsModal.js
"use client";

import { useState, useEffect } from 'react';
import { useModal } from '../../context/ModalContext';

export default function GoogleReviewsModal() {
  const { modalType, closeModal } = useModal();
  const [reviews, setReviews] = useState([]);
  const [filteredReviews, setFilteredReviews] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (modalType === 'googleReviews') {
      setLoading(true);
      fetch("https://us-central1-montaj-89fe5.cloudfunctions.net/api/get-google-reviews?placeId=ChIJ0efGCtud-DkRlTa4q2OA_Fs")
        .then(res => res.json())
        .then(data => {
          const sortedReviews = (data.reviews || []).sort((a, b) => b.time - a.time);
          setReviews(sortedReviews);
          setFilteredReviews(sortedReviews);
        })
        .catch(err => console.error("Could not load reviews.", err))
        .finally(() => setLoading(false));
    }
  }, [modalType]);
  
  useEffect(() => {
    const filtered = reviews.filter(r => r.author_name.toLowerCase().includes(searchTerm.toLowerCase()));
    setFilteredReviews(filtered);
  }, [searchTerm, reviews]);

  if (modalType !== 'googleReviews') return null;

  return (
    <div onClick={closeModal} className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col">
        <div className="p-4 border-b"><h2 className="font-serif text-xl font-semibold">Google Reviews</h2></div>
        <div className="p-4">
          <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search reviewer name..." className="w-full p-2 border rounded"/>
        </div>
        <div className="flex-grow p-4 overflow-y-auto">
          {loading ? <p>Loading...</p> : filteredReviews.map(r => (
            <div key={r.time} className="mb-3 border rounded-lg p-3">
              <p className="font-bold">{r.author_name}</p>
              <p className="text-yellow-400">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</p>
              <p className="text-sm mt-1">{r.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}