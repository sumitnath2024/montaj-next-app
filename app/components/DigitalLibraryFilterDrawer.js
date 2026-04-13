"use client";

import { Fragment, useEffect, useState } from 'react';

// A reusable section for filters with search functionality
const FilterSection = ({ title, options, selectedValue, onSelect, searchQuery, onSearchChange }) => {
  
  // --- THIS IS THE FIX ---
  const isCategory = title.toLowerCase() === 'category';

  const filteredOptions = Array.isArray(options) ? options.filter(option => {
    // Get the name (string) to search, whether from an object or the string itself
    const name = isCategory ? option?.name : option; 
    
    // Safety check: only filter if 'name' is a valid string
    if (typeof name === 'string') {
      return name.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return false; // Filter out null/undefined/non-string values
  }) : []; // Default to empty array if options isn't an array
  // --- END OF FIX ---

  return (
    <div className="py-4 border-b border-stone-200">
      <h3 className="font-semibold text-stone-800 mb-3">{title}</h3>
      <div className="relative mb-3">
        {/* Search Icon */}
        <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"></i>
        {/* Search Input */}
        <input
          type="search"
          placeholder={`Search ${title}...`}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-9 pr-3 py-1.5 text-sm border border-stone-300 rounded-md focus:ring-orange-500 focus:border-orange-500"
        />
      </div>
      {/* Scrollable area for filter options */}
      <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pr-2">
        {filteredOptions.length > 0 ? (
          filteredOptions.map(option => {
            
            // --- FIX 2: Handle both objects and strings ---
            const id = isCategory ? option.id : option;
            const name = isCategory ? option.name : option;
            const isSelected = selectedValue === id;
            // --- END OF FIX 2 ---

            return (
              <button
                key={id} // Use the unique ID
                type="button"
                onClick={() => onSelect(isSelected ? null : id)} // Select the ID
                className={`px-3 py-1 text-sm rounded-full border transition-colors ${
                  isSelected
                    ? 'bg-orange-500 border-orange-500 text-white font-semibold'
                    : 'bg-white border-stone-300 text-stone-700 hover:bg-stone-100'
                }`}
              >
                {name} {/* Render the name */}
              </button>
            );
          })
        ) : (
          <p className="text-sm text-stone-500">No matches found.</p>
        )}
      </div>
    </div>
  );
};


// The updated filter drawer component
export default function DigitalLibraryFilterDrawer({ isOpen, onClose, options, selected, onChange, onClear }) {
    const [searchQueries, setSearchQueries] = useState({
        category: '',
        author: '',
    });

    const handleSearchChange = (section, query) => {
        setSearchQueries(prev => ({ ...prev, [section.toLowerCase()]: query }));
    };

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'auto';
        }
        return () => {
            document.body.style.overflow = 'auto';
        };
    }, [isOpen]);

    return (
        <Fragment>
            {/* Background Overlay */}
            <div 
                className={`fixed inset-0 bg-black/40 z-40 transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={onClose}
                aria-hidden="true"
            />
            {/* Drawer Panel */}
            <div
                className={`fixed top-0 right-0 h-full w-full max-w-sm bg-white shadow-xl z-50 transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
            >
                <div className="flex flex-col h-full">
                    <div className="flex items-center justify-between p-4 border-b border-stone-200">
                        <h2 className="text-lg font-bold text-stone-800">Filter Books</h2>
                        <button onClick={onClose} className="text-stone-500 hover:text-stone-800">
                            <i className="fas fa-times fa-lg"></i>
                        </button>
                    </div>
                    
                    <div className="flex-grow p-4 overflow-y-auto">
                        <FilterSection 
                            title="Category" 
                            options={options.category} 
                            selectedValue={selected.category} 
                            onSelect={(val) => onChange('category', val)}
                            searchQuery={searchQueries.category}
                            onSearchChange={(query) => handleSearchChange('Category', query)}
                        />
                        <FilterSection 
                            title="Author" 
                            options={options.author} 
                            selectedValue={selected.author} 
                            onSelect={(val) => onChange('author', val)}
                            searchQuery={searchQueries.author}
                            onSearchChange={(query) => handleSearchChange('Author', query)}
                        />
                    </div>
                    
                    <div className="p-4 border-t border-stone-200 flex gap-4">
                        <button 
                            onClick={onClear} 
                            className="w-1/2 py-2 px-4 text-sm font-semibold text-stone-700 bg-stone-100 border border-stone-200 rounded-lg hover:bg-stone-200 transition"
                        >
                            Clear All
                        </button>
                        <button 
                            onClick={onClose} 
                            className="w-1/2 py-2 px-4 text-sm font-semibold text-white bg-orange-500 rounded-lg hover:bg-orange-600 transition"
                        >
                            Show Results
                        </button>
                    </div>
                </div>
            </div>
        </Fragment>
    );
}