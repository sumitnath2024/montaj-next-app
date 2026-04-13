// The path is correct if your 'firebase' folder is at the root
import { db } from '../firebase/config';

export default async function sitemap() {
  const baseUrl = 'https://www.montajpublishinghouse.in';

  // --- 1. Static Pages (Removed /digital-library) ---
  // For static pages, the build date is fine.
  const staticRoutes = [
    '/',
    '/about-us',
    '/privacy-policy',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date().toISOString(), // OK for static pages
  }));

  // --- 2. Dynamic Physical Book Pages (E-Book Pages removed) ---
  const bookSnapshot = await db.collection('book_inventory').get();
  const bookRoutes = bookSnapshot.docs.map((doc) => {
    // !! ASSUMPTION: Use the real date field from your database
    const lastModDate = doc.data().updatedAt
      ? doc.data().updatedAt.toDate().toISOString()
      : new Date().toISOString(); // Fallback

    return {
      url: `${baseUrl}/book/${doc.id}`,
      lastModified: lastModDate,
    };
  });

  // --- 3. Combine them all ---
  return [...staticRoutes, ...bookRoutes];
}