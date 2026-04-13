// app/gallery/[id]/page.js

"use client"; 
import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase/config'; 
import ShareButtonsImages from '../../components/ShareButtonsImages';
import Link from 'next/link';
// CORRECTED IMPORTS: Import useParams to access route parameters in a Client Component
import { useRouter, useParams } from 'next/navigation'; 

// --- Swiper Imports ---
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import IconMenu from '../../components/layout/IconMenu';

import ImageViewerModal from '../../components/modals/ImageViewerModal';

// CORRECTED: Remove 'params' from the props list as we will use the useParams hook
export default function GalleryImagePage() { 
  const router = useRouter(); 
  
  // CORRECTED: Use useParams hook to get the ID, which avoids the console warning
  const params = useParams();
  const { id } = params; 
  // --- END OF CORRECTION ---

  const [imageData, setImageData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [allImages, setAllImages] = useState([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalCurrentIndex, setModalCurrentIndex] = useState(0);

  useEffect(() => {
    const fetchGalleryData = async () => {
      setLoading(true);
      try {
        if (!id) return; // Ensure ID exists before fetching

        const docRef = db.collection('gallery').doc(id);
        const docSnap = await docRef.get();
        if (docSnap.exists) {
          setImageData(docSnap.data());
        } else {
          console.error("No such document!");
        }

        // Fetch all images sorted by creation time
        const gallerySnapshot = await db.collection('gallery')
                                      .orderBy('createdAt', 'desc')
                                      .get();
        
        const fetchedImages = gallerySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setAllImages(fetchedImages);

      } catch (error) {
        console.error("Error fetching gallery data:", error);
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchGalleryData();
  }, [id]); 

  // --- NAVIGATION LOGIC: Calculate Next and Previous IDs from the array ---
  const currentIndex = allImages.findIndex(img => img.id === id);
  const prevImage = allImages[currentIndex - 1];
  const nextImage = allImages[currentIndex + 1];
  const prevId = prevImage ? prevImage.id : null;
  const nextId = nextImage ? nextImage.id : null;
  // ----------------------------------------------------------------------
  
  // --- MODAL CONTROLS ---
  const handleOpenModal = () => {
    setModalCurrentIndex(currentIndex > -1 ? currentIndex : 0);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleModalNavigate = (newIndex) => {
    setModalCurrentIndex(newIndex);
  };
  
  // --- KEYBOARD NAVIGATION (Left/Right Arrow Keys) ---
  useEffect(() => {
    const handleKeyDown = (event) => {
      // Ignore keypress if the full-screen modal is open
      if (isModalOpen) return; 

      if (event.key === 'ArrowLeft' && prevId) {
        router.push(`/gallery/${prevId}`);
      } else if (event.key === 'ArrowRight' && nextId) {
        router.push(`/gallery/${nextId}`);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [prevId, nextId, router, isModalOpen]); 
  // ----------------------------------------------------
  
  if (loading) {
    return <div className="text-center py-20">Loading image...</div>;
  }

  if (!imageData) {
    return <div className="text-center py-20">Image not found.</div>;
  }

  // --- Date formatting ---
  let formattedDate = '';
  if (imageData.date) {
    try {
      formattedDate = new Date(imageData.date).toLocaleString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch (e) {
      formattedDate = imageData.date; 
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <IconMenu /> 

      {/* --- RENDER FIXED NAVIGATION ARROWS --- */}
      <GalleryFixedNavigationArrows prevId={prevId} nextId={nextId} />
      {/* -------------------------------------- */}

      <div className="bg-white shadow-xl rounded-lg overflow-hidden">
        
        <div className="w-full bg-stone-100">
          <img
            src={imageData.imageUrl}
            alt={imageData.caption || 'Gallery Image'}
            className="w-full h-auto object-contain max-h-[75vh] cursor-pointer"
            onClick={handleOpenModal}
          />
        </div>
        
        <div className="p-6 md:p-10">
		      {imageData.caption && (
            <h1 className="text-3xl font-bold text-stone-800 mb-3">
              {imageData.caption}
            </h1>
          )}
          <div className="text-sm text-stone-500 mb-4">
            {formattedDate}
            {imageData.time && ` at ${imageData.time}`}
          </div>
          {imageData.about && (
            <p className="text-lg text-stone-700 leading-relaxed mb-8">
              {imageData.about}
            </p>
          )}
          <ShareButtonsImages bookTitle={imageData.caption || 'Beautiful Image'} />
        </div>
      </div>

      {/* --- Swiper Carousel (Thumbnail Navigation) --- */}
      {allImages.length > 0 && (
        <div className="mt-16">
          <h2 className="text-2xl font-bold text-stone-800 mb-6">আরও দেখুন গ্যালারি থেকে</h2>
          <Swiper
            modules={[Navigation, Pagination]}
            spaceBetween={16}
            slidesPerView={2}
            navigation
            pagination={{ clickable: true }}
            initialSlide={currentIndex > -1 ? currentIndex : 0}
            breakpoints={{
              640: { slidesPerView: 3 },
              1024: { slidesPerView: 4 },
            }}
            className="w-full h-auto"
          >
            {allImages.map((img) => (
              <SwiperSlide key={img.id}>
                <Link 
                  href={`/gallery/${img.id}`} 
                  className="block relative aspect-square overflow-hidden rounded-lg group bg-stone-100"
                >
                  <img
                    src={img.imageUrl}
                    alt={img.caption || "Gallery thumbnail"}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                    loading="lazy"
                  />
                  {img.id === id && (
                    <div className="absolute inset-0 ring-4 ring-orange-500 rounded-lg pointer-events-none"></div>
                  )}
                </Link>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      )}

      {/* --- ImageViewerModal (Full-screen Navigation) --- */}
      {isModalOpen && allImages.length > 0 && (
        <ImageViewerModal
          images={allImages}
          currentIndex={modalCurrentIndex}
          onClose={handleCloseModal}
          onNavigate={handleModalNavigate}
        />
      )}
    </div>
  );
}

// --- FIXED ARROWS COMPONENT FOR GALLERY ---
const GalleryFixedNavigationArrows = ({ prevId, nextId }) => {
    const NavButton = ({ id, direction }) => {
        if (!id) return null; 

        const isPrev = direction === 'prev';
        const iconClass = isPrev ? 'fas fa-chevron-left' : 'fas fa-chevron-right';
        const positionClass = isPrev ? 'left-0' : 'right-0';
        
        // Note: No labels are included here, only icons, to maximize space on the image page
        return (
          <Link href={`/gallery/${id}`} scroll={false}
            className={`fixed top-1/2 -translate-y-1/2 z-40 p-3 m-2 md:p-4 md:m-0 
                        bg-white bg-opacity-80 hover:bg-opacity-100 
                        shadow-lg rounded-full 
                        text-stone-700 hover:text-stone-900 transition-all 
                        border border-stone-200 cursor-pointer 
                        ${positionClass} flex items-center`
            }
          >
            <i className={iconClass}></i>
          </Link>
        );
    };

    return (
        <>
            <NavButton id={prevId} direction="prev" />
            <NavButton id={nextId} direction="next" />
        </>
    );
};