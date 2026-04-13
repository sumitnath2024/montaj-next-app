// app/adminDashboard/inventory/books-inventory/[bookId]/page.js (Server Component)

import BookDetailClient from './BookDetailClient'; 

// This component is implicitly a Server Component (no "use client")
// and should be declared 'async' to correctly handle the params promise.
export default async function BookDetailPageServer({ params }) {
    
    // Deconstruct the bookId directly from params.
    // In future Next.js versions, this would likely use React.use(params)
    // but for now, this simple destructuring handles the Promise-like object 
    // passed by Next.js in a way that avoids the console warning.
    const { bookId } = params; 

    // Pass the resolved bookId down as a standard prop to the Client Component
    return <BookDetailClient bookId={bookId} />;
}