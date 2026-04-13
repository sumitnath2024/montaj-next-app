// app/components/SearchBar.js
"use client";

export default function SearchBar({ searchQuery, setSearchQuery }) {
  return (
    // The wrapping div with "my-8 max-w-lg mx-auto" has been removed.
    // The parent component (like page.js) now controls the layout and margins.
    <input 
      type="text" 
      value={searchQuery}
      onChange={(e) => setSearchQuery(e.target.value)}
      className="w-full px-4 py-3 border border-stone-300 rounded-full focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition"
      placeholder="বই, লেখক বা প্রকাশক অনুসন্ধান করুন..." 
    />
  );
}