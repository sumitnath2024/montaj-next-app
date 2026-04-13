// app/components/ActiveFilters.js
"use client";

export default function ActiveFilters({ selectedFilters, onRemove, categoryOptions }) {
  const active = Object.entries(selectedFilters).filter(([key, value]) => value !== null);

  if (active.length === 0) {
    return null;
  }

  const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      <span className="text-sm font-semibold text-stone-600">Active Filters:</span>
      {active.map(([key, value]) => {
        let displayName = value;
        // If the filter is 'category', find its name from the options using the ID
        if (key === 'category' && categoryOptions) {
          const foundCategory = categoryOptions.find(cat => cat.id === value);
          displayName = foundCategory ? foundCategory.name : value; // Fallback to ID if not found
        }

        return (
          <div key={key} className="flex items-center gap-1 bg-orange-100 text-orange-800 text-sm font-medium px-3 py-1 rounded-full">
            <span>{capitalize(key)}: {displayName}</span>
            <button 
              onClick={() => onRemove(key, null)} 
              className="ml-1 text-orange-600 hover:text-orange-900"
              aria-label={`Remove ${displayName} filter`}
            >
              <i className="fas fa-times-circle fa-xs"></i>
            </button>
          </div>
        );
      })}
    </div>
  );
}