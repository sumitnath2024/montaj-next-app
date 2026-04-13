// app/components/modals/EpubDetailModal.js
"use client";

import { useModal } from '../../context/ModalContext';
import Image from 'next/image';

export default function EpubDetailModal() {
  const { modalType, modalProps, closeModal } = useModal();
  console.log("EpubDetailModal rendering, current modalType:", modalType);

  if (modalType !== 'epubDetail') return null;

  const { epub } = modalProps;

  return (
    <div onClick={closeModal} className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="font-serif text-xl font-semibold">{epub.name}</h2>
          <button onClick={closeModal} className="text-stone-400 hover:text-stone-800"><i className="fas fa-times text-xl"></i></button>
        </div>
        <div className="flex-grow p-6 overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="col-span-1"><Image src={epub.coverUrl || '/img/placeholder.jpg'} alt={epub.name} width={300} height={450} className="rounded-md shadow-md w-full h-auto object-contain" /></div>
            <div className="col-span-2 space-y-2 text-sm">
              <p><strong>English Title:</strong> {epub.ename || 'N/A'}</p>
              <p><strong>Author:</strong> {epub.author || 'N/A'}</p>
              <p><strong>Access:</strong> {epub.accessModel || 'N/A'}</p>
              <p><strong>Price:</strong> ₹{epub.sellPrice || 0}</p>
              <p><strong>Description:</strong> {epub.description || 'N/A'}</p>
              {epub.sampleUrl && <a href={epub.sampleUrl} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">View Sample</a>}
              {epub.fullUrl && <a href={epub.fullUrl} target="_blank" rel="noopener noreferrer" className="text-green-500 hover:underline ml-4">View Full EPUB</a>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}