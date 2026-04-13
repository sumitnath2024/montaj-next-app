// app/components/BookNavigationLinks.js

'use client';

import Link from 'next/link';

// Bengali labels for the component
const NAV_LABELS = {
    bn: { prev: 'পূর্ববর্তী বই', next: 'পরবর্তী বই' },
    en: { prev: 'Previous Book', next: 'Next Book' }, // English fallback
};

export default function BookNavigationLinks({ prevId, nextId, lang, className }) {
  const L = NAV_LABELS[lang] || NAV_LABELS.en;

  // The component renders a flex container to show the links on opposite sides
  return (
    <div className={`flex justify-between w-full ${className}`}>
      
      {/* Previous Book Link */}
      {prevId ? (
        <Link href={`/book/${prevId}`} scroll={true}
          className="flex items-center text-orange-600 hover:text-orange-800 transition-colors p-2 font-semibold"
        >
          <i className="fas fa-chevron-left mr-2"></i>
          {L.prev}
        </Link>
      ) : (
        // Disabled/placeholder text when no previous book exists
        <span className="p-2 text-stone-400 font-semibold">{L.prev}</span>
      )}

      {/* Next Book Link */}
      {nextId ? (
        <Link href={`/book/${nextId}`} scroll={true}
          className="flex items-center text-orange-600 hover:text-orange-800 transition-colors p-2 font-semibold"
        >
          {L.next}
          <i className="fas fa-chevron-right ml-2"></i>
        </Link>
      ) : (
        // Disabled/placeholder text when no next book exists
        <span className="p-2 text-stone-400 font-semibold">{L.next}</span>
      )}
    </div>
  );
}