// app/components/Loader.js
export default function Loader() {
  return (
    <div className="flex justify-center items-center py-20" aria-live="polite" aria-busy="true">
      <div 
        className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-orange-500" 
        role="status"
      >
        <span className="sr-only">Loading...</span>
      </div>
    </div>
  );
}