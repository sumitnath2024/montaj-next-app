// app/components/BookNavigationArrows.js

'use client';

import Link from 'next/link';

// Bengali labels for the component
const NAV_LABELS = {
    bn: { prev: '', next: '' },
    en: { prev: '', next: '' },
};

export default function BookNavigationArrows({ prevId, nextId, lang }) {
  const L = NAV_LABELS[lang];

  // Helper function to build the Link component
  const NavButton = ({ id, direction, label }) => {
    if (!id) return null; // Don't show button if there's no book

    // Determine the icon and position based on direction
    const isPrev = direction === 'prev';
    const iconClass = isPrev ? 'fas fa-chevron-left mr-2' : 'fas fa-chevron-right ml-2';
    const positionClass = isPrev ? 'left-0' : 'right-0';
    const labelHiddenClass = 'hidden md:inline';

    return (
      <Link href={`/book/${id}`} scroll={true}
        className={`fixed top-1/2 -translate-y-1/2 z-40 p-3 m-2 md:p-4 md:m-0 
                    bg-white bg-opacity-80 hover:bg-opacity-100 
                    shadow-lg rounded-full md:rounded-lg 
                    text-stone-700 hover:text-stone-900 transition-all 
                    border border-stone-200 cursor-pointer 
                    ${positionClass} flex items-center`
        }
      >
        {isPrev && <i className={iconClass}></i>}
        <span className={labelHiddenClass}>{label}</span>
        {!isPrev && <i className={iconClass}></i>}
      </Link>
    );
  };

  return (
    <>
      {/* Desktop Arrows (Fixed position) */}
      <NavButton id={prevId} direction="prev" label={L.prev} />
      <NavButton id={nextId} direction="next" label={L.next} />
      
      {/* Mobile Swipe Simulation Note: 
          For actual mobile swipe detection, you would need a touch event handler 
          on the main content div, which is beyond a simple component. 
          The fixed arrows above provide the same functionality on mobile.
      */}
    </>
  );
}