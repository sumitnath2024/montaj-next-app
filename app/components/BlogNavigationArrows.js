// app/components/BlogNavigationArrows.js

'use client';

import Link from 'next/link';

// Localized labels for the component
const NAV_LABELS = {
    bn: { prev: '', next: '' },
    en: { prev: '', next: '' },
};

/**
 * Renders fixed-position arrows for navigating between blog posts.
 * @param {string | null} prevId - The ID of the previous blog post.
 * @param {string | null} nextId - The ID of the next blog post.
 * @param {'en' | 'bn'} lang - The current language context.
 */
export default function BlogNavigationArrows({ prevId, nextId, lang }) {
  const L = NAV_LABELS[lang];

  // Helper function to build the Link component
  const NavButton = ({ id, direction, label }) => {
    // 1. Don't show button if there's no blog post ID provided
    if (!id) return null; 

    // 2. Determine styling and icons based on direction
    const isPrev = direction === 'prev';
    // For blogs, we'll use a slightly different class name for clarity if needed, 
    // but sticking to standard chevrons.
    const iconClass = isPrev ? 'fas fa-chevron-left mr-2' : 'fas fa-chevron-right ml-2';
    const positionClass = isPrev ? 'left-0' : 'right-0';
    // Only show the label on medium (md) screens and up
    const labelHiddenClass = 'hidden md:inline';

    return (
      <Link 
        href={`/blogs/${id}`} // Path changed from /book/ to /blogs/
        scroll={true}
        className={`fixed top-1/2 -translate-y-1/2 z-40 p-3 m-2 md:p-4 md:m-0 
                    bg-white bg-opacity-80 hover:bg-opacity-100 
                    shadow-lg rounded-full md:rounded-lg 
                    text-stone-700 hover:text-stone-900 transition-all 
                    border border-stone-200 cursor-pointer 
                    ${positionClass} flex items-center`
        }
      >
        {/* Render icon before label for 'prev' */}
        {isPrev && <i className={iconClass}></i>}
        <span className={labelHiddenClass}>{label}</span>
        {/* Render icon after label for 'next' */}
        {!isPrev && <i className={iconClass}></i>}
      </Link>
    );
  };

  return (
    <>
      {/* Previous Blog Post Arrow */}
      <NavButton id={prevId} direction="prev" label={L.prev} />
      
      {/* Next Blog Post Arrow */}
      <NavButton id={nextId} direction="next" label={L.next} />
    </>
  );
}