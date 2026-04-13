"use client";

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { db } from '../../firebase/config';
import { documentId } from 'firebase/firestore';
import BookCard from '../components/BookCard';
import ImageSlideshow from '../components/ImageSlideshow';
import SearchBar from '../components/SearchBar';
import BookCarousel from '../components/carousels/BookCarousel';
import MontajFeaturedSlideshow from '../components/MontajFeaturedSlideshow';
import IconMenu from '../components/layout/IconMenu';
import FilterDrawer from '../components/FilterDrawer';
import ActiveFilters from '../components/ActiveFilters';
import ScrollingText from '../components/ScrollingText';
import AuthorSlideshow from '../components/AuthorSlideshow';
import ImageGallerySection from '../components/ImageGallerySection';
import BlogGallerySection from '../components/BlogGallerySection';
import EbookGallerySection from '../components/EbookGallerySection';
import Navbar from '../components/layout/Navbar';


// =======================================================
// 🎯 RANDOMIZATION LOGIC (Step 1)
// Fisher-Yates Shuffle Algorithm to randomize book loading
// =======================================================
function shuffleArray(array) {
  // Create a copy to avoid mutating the original array passed in
  const shuffledArray = [...array];
  for (let i = shuffledArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffledArray[i], shuffledArray[j]] = [shuffledArray[j], shuffledArray[i]];
  }
  return shuffledArray;
}


export default function HomePage() {

    const [allBooks, setAllBooks] = useState([]);
    const [filteredBooks, setFilteredBooks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [carousels, setCarousels] = useState([]);
    const [montajBooks, setMontajBooks] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [filterOptions, setFilterOptions] = useState({
      category: [], author: [], publisher: [], language: [],
    });
    const [selectedFilters, setSelectedFilters] = useState({
      category: null, author: null, publisher: null, language: null,
    });
    const searchResultsRef = useRef(null);

    const [isNavigating, setIsNavigating] = useState(false);

    const [isSearchVisible, setIsSearchVisible] = useState(false);

    const [scrollingText, setScrollingText] = useState('');

    const [currentPage, setCurrentPage] = useState(0);
    const booksPerPage = 15;

    const heroImages = ["/img/hero1.jpg", "/img/hero2.jpg", "/img/hero3.jpg"];
    const midImages = ["/img/B1.jpg", "/img/B2.jpg", "/img/B3.jpg"];
    const footImages = ["/img/B4.jpg", "/img/B5.jpg", "/img/B6.jpg"];

    useEffect(() => {

        const fetchInitialData = async () => {
            setLoading(true);
            try {
              const booksPromise = db.collection('book_inventory').get();
              const categoriesPromise = db.collection("categories").get();
              const frontpagePromise = db.collection("frontpage_categories").get();

              const scrollingTextPromise = db.collection("site_content").doc("scrolling_text").get();

              const resolvedSnapshots = await Promise.all([
                  booksPromise,
                  categoriesPromise,
                  frontpagePromise,
                  scrollingTextPromise
              ]);

              const booksSnapshot = resolvedSnapshots[0];
              const categoriesSnapshot = resolvedSnapshots[1];
              const frontpageSnapshot = resolvedSnapshots[2];
              const scrollingTextDoc = resolvedSnapshots[3];

              if (scrollingTextDoc.exists) {
                setScrollingText(scrollingTextDoc.data().message);
              }

              const books = booksSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

              // 🎯 THE CRITICAL CHANGE (Step 2): Apply Shuffle instead of name sorting
              const shuffledBooks = shuffleArray(books);
              setAllBooks(shuffledBooks);

              // Filter Montaj books from the *original* array before shuffling
              const montajFilteredBooks = books.filter(book => book.publisher === 'Montaj' || book.epublisher === 'Montaj');
              setMontajBooks(montajFilteredBooks);

              const carouselDataPromises = frontpageSnapshot.docs.map(async (categoryDoc) => {
                  const categoryId = categoryDoc.id;
                  const categoryName = categoryDoc.data().name;
                  const assignedBooksSnap = await db.collection("frontpage_categories").doc(categoryId).collection("assigned_books").get();
                  const bookIds = assignedBooksSnap.docs.map(doc => doc.id);

                  if (bookIds.length === 0) {
                      return { title: categoryName, books: [] };
                  }

                  const bookChunks = [];
                  for (let i = 0; i < bookIds.length; i += 30) {
                      bookChunks.push(bookIds.slice(i, i + 30));
                  }

                  const bookPromises = bookChunks.map(chunk =>
                      db.collection("book_inventory")
                        .where(documentId(), "in", chunk)
                        .get()
                  );

                  const chunkSnapshots = await Promise.all(bookPromises);
                  const assignedBooks = [];
                  chunkSnapshots.forEach(snap => {
                      snap.docs.forEach(doc => assignedBooks.push({ id: doc.id, ...doc.data() }));
                  });

                  const orderedBooks = bookIds.map(id => assignedBooks.find(book => book.id === id)).filter(Boolean);

                  return { title: categoryName, books: orderedBooks };
              });

              const resolvedCarousels = await Promise.all(carouselDataPromises);
              setCarousels(resolvedCarousels);

              const usedSubcategoryIds = new Set(books.map(book => book.subcategory).filter(Boolean));
              let allPossibleCategories = [];
              const booksCat = categoriesSnapshot.docs.find(doc => doc.data().name === "Books");
              if (booksCat) {
                const subsSnap = await db.collection("categories").doc(booksCat.id).collection("subcategories").get();
                allPossibleCategories = subsSnap.docs.map(doc => ({ id: doc.id, name: doc.data().name }));
              }
              const relevantCategories = allPossibleCategories.filter(cat => usedSubcategoryIds.has(cat.id));
              const authors = [...new Set(books.map(b => b.author).filter(Boolean))];
              const publishers = [...new Set(books.map(b => b.publisher).filter(Boolean))];
              const languages = [...new Set(books.map(b => b.language).filter(Boolean))];
              setFilterOptions({
                category: relevantCategories.sort((a, b) => a.name.localeCompare(b.name)),
                author: authors.sort(),
                publisher: publishers.sort(),
                language: languages.sort(),
              });

            } catch (error) {
              console.error("Error fetching initial page data: ", error);
            } finally {
              setLoading(false);
            }
          };
          fetchInitialData();
    }, []);


    const isFiltering =
      searchQuery.length > 0 || Object.values(selectedFilters).some(value => value !== null);

    useEffect(() => {
        if (isFiltering) {
            // Note: Filtering should always use the original, unshuffled 'books' data if possible,
            // but since 'allBooks' is only used for pagination now, filtering off a copy of it is fine.
            let booksToFilter = [...allBooks];
            if (searchQuery) {
                const lowercasedQuery = searchQuery.toLowerCase();
                booksToFilter = booksToFilter.filter(book =>
                    book.name?.toLowerCase().includes(lowercasedQuery) ||
                    book.author?.toLowerCase().includes(lowercasedQuery) ||
                    book.publisher?.toLowerCase().includes(lowercasedQuery)||
					book.ename?.toLowerCase().includes(lowercasedQuery) ||
					book.eauthor?.toLowerCase().includes(lowercasedQuery)
                );
            }
            Object.keys(selectedFilters).forEach(key => {
                const value = selectedFilters[key];
                if (value) {
                    if (key === 'category') {
                        booksToFilter = booksToFilter.filter(book => book.subcategory === value);
                    } else {
                        booksToFilter = booksToFilter.filter(book => book[key]?.trim() === value.trim());
                    }
                }
            });
            setFilteredBooks(booksToFilter);
		// 🎯 ADD THIS PART: Trigger signal if no books are found
				if (booksToFilter.length === 0) {
					window.dispatchEvent(new CustomEvent('search-no-results'));
				}
            if (searchResultsRef.current && isSearchVisible) {
                searchResultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }
    }, [searchQuery, selectedFilters, allBooks, isFiltering, isSearchVisible]);

    const handleFilterChange = (key, value) => { setSelectedFilters(prev => ({ ...prev, [key]: value })); };
    const clearAllFilters = () => {
        setSelectedFilters({ category: null, author: null, publisher: null, language: null });
        setSearchQuery('');
        setIsDrawerOpen(false);
        setIsSearchVisible(false);
    };

    const totalPages = Math.ceil(allBooks.length / booksPerPage);
    const startIndex = currentPage * booksPerPage;
    const currentBooksOnPage = allBooks.slice(startIndex, startIndex + booksPerPage);
    const handleNextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages - 1));
    const handlePrevPage = () => setCurrentPage(prev => Math.max(prev - 1, 0));

    const PaginationControls = () => (
      <div className="flex justify-between items-center mt-4 mb-8">
        <button
          onClick={handlePrevPage}
          disabled={currentPage === 0}
          className="flex items-center gap-2 px-5 py-2 bg-orange-500 text-white font-bold rounded-lg shadow-md hover:bg-orange-600 hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200 disabled:bg-stone-400 disabled:shadow-md disabled:transform-none disabled:cursor-not-allowed"
        >
          <i className="fas fa-arrow-left"></i>
          <span>পূর্ববর্তী</span>
        </button>
		<span className="text-lg text-stone-700 font-bold">
		  {totalPages > 0 ? `পৃষ্ঠা ${currentPage + 1} / ${totalPages}` : ''}
		</span>
        <button
          onClick={handleNextPage}
          disabled={currentPage >= totalPages - 1}
          className="flex items-center gap-2 px-5 py-2 bg-orange-500 text-white font-bold rounded-lg shadow-md hover:bg-orange-600 hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200 disabled:bg-stone-400 disabled:shadow-md disabled:transform-none disabled:cursor-not-allowed"
        >
          <span>পরবর্তী</span>
          <i className="fas fa-arrow-right"></i>
        </button>
      </div>
    );

    const toggleSearchVisibility = () => {
        setIsSearchVisible(prev => !prev);
        if (isSearchVisible) {
            setIsDrawerOpen(false);
        }
    };

  return (
    // 🎯 H1 Heading added for the main page title
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-2 py-1">
	    <Navbar 
            onSearchToggle={toggleSearchVisibility}  
            isSearchEnabled={true} 
            isSearchVisible={isSearchVisible}
            searchComponent={
                <SearchBar searchQuery={searchQuery} setSearchQuery={setSearchQuery} />
            }
            filterButton={
                <button
                    onClick={() => setIsDrawerOpen(true)}
                    className="flex items-center gap-2 px-3 py-2 bg-white border border-stone-300 rounded-lg shadow-sm hover:bg-stone-50 transition-all shrink-0"
                >
                    <i className="fas fa-filter text-orange-500"></i>
                    <span className="hidden sm:block font-semibold text-stone-700 text-sm">Filters</span>
                </button>
            }
        />
        <h1 className="sr-only">Bookstore Home Page</h1>
        <ScrollingText text={scrollingText} />      
	   <IconMenu />
	  <ImageSlideshow images={heroImages} />

      {/* =========== MAIN PAGE CONTENT =========== */}
      {loading ? (
  <p className="text-center text-stone-500 py-10">বই লোড হচ্ছে...</p>
) : (
  <>
      {/* 🎯 NEW: Show Search/Filter Results if active */}
      {isFiltering ? (
          <div ref={searchResultsRef} className="my-12 animate-in fade-in duration-500">
              <h2 className="text-2xl font-bold text-stone-800 mb-6 border-b-2 border-orange-500 pb-2">
                  খোঁজ পাওয়া গেছে ({filteredBooks.length})
              </h2>
              
              {filteredBooks.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-6 gap-y-10">
                      {filteredBooks.map(book => (
                          <BookCard key={book.id} book={book} />
                      ))}
                  </div>
              ) : (
                  <div className="text-center py-20">
                      <p className="text-xl text-stone-500">দুঃখিত, কোনো বই পাওয়া যায়নি।</p>
                      <button 
                        onClick={clearAllFilters}
                        className="mt-4 text-orange-600 font-bold underline"
                      >
                        সব ফিল্টার মুছুন
                      </button>
                  </div>
              )}
          </div>
      ) : (
          /* 🎯 Show Default Homepage when NOT filtering */
          <>
              {montajBooks.length > 0 && (
                  <div className="my-12">
                      <MontajFeaturedSlideshow books={montajBooks} />
                  </div>
              )}

              <div className="my-12">
                  <h2 className="text-2xl font-bold text-stone-800 mb-6 border-b-2 border-orange-500 pb-2">
                      সকল পুস্তক
                  </h2>
                  {totalPages > 1 && <PaginationControls />}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-6 gap-y-10">
                      {currentBooksOnPage.map(book => <BookCard key={book.id} book={book} />)}
                  </div>
                  {totalPages > 1 && <PaginationControls />}
              </div>

              <AuthorSlideshow />
              <ImageSlideshow images={midImages} />

              <div className="my-12">
                  {carousels.map(carousel => (
                      <BookCarousel key={carousel.title} title={carousel.title} books={carousel.books} />
                  ))}
              </div>
			  <BlogGallerySection />
			  <EbookGallerySection />
              <ImageGallerySection />			  
              <ImageSlideshow images={footImages} />
          </>
      )}
  </>
)}

      <FilterDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        options={filterOptions}
        selected={selectedFilters}
        onChange={handleFilterChange}
        onClear={clearAllFilters}
      />
    </div>
  );
}