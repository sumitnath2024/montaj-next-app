// app/components/modals/SampleViewerModal.js
"use client";

import { useState, useEffect, useRef } from 'react';
import { useModal } from '../../context/ModalContext';
import Image from 'next/image';

export default function SampleViewerModal() {
  const { modalType, modalProps, closeModal } = useModal();
  const { images = [], startIndex = 0 } = modalProps;
  
  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const imageRef = useRef(null);

  // Effect to handle opening and closing the modal
  useEffect(() => {
    if (modalType === 'sampleViewer') {
      setCurrentIndex(startIndex);
      resetTransform();
    }
  }, [modalType, startIndex]);

  // Effect to handle fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  if (modalType !== 'sampleViewer') return null;

  const resetTransform = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };
  
  const goToPrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      resetTransform();
    }
  };

  const goToNext = () => {
    if (currentIndex < images.length - 1) {
      setCurrentIndex(currentIndex + 1);
      resetTransform();
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };
  
  // Mouse Pan & Zoom handlers
  const handleMouseDown = (e) => { if (!isFullscreen) return; setIsDragging(true); setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y }); };
  const handleMouseUp = () => { if (!isFullscreen) return; setIsDragging(false); };
  const handleMouseMove = (e) => { if (isDragging && isFullscreen) { setOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y }); } };
  const handleWheel = (e) => {
    if (!isFullscreen) return;
    e.preventDefault();
    const scaleAmount = e.deltaY > 0 ? -0.1 : 0.1;
    setScale(prev => Math.max(0.5, Math.min(5, prev + scaleAmount)));
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-[60] flex flex-col items-center justify-center" onMouseMove={handleMouseMove} onMouseUp={handleMouseUp}>
      {/* Close Button (Top Right) */}
      <button onClick={closeModal} className="absolute top-4 right-4 text-white/70 hover:text-white transition-colors z-10">
        <i className="fas fa-times text-3xl"></i>
      </button>
      
      {/* Main Image Viewer */}
      <div className="relative w-full h-full flex items-center justify-center" onWheel={handleWheel}>
        <div ref={imageRef} onMouseDown={handleMouseDown} style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, cursor: isFullscreen ? (isDragging ? 'grabbing' : 'grab') : 'default' }} className="transition-transform duration-100">
          <Image
            src={images[currentIndex]}
            alt={`Sample image ${currentIndex + 1}`}
            width={800}
            height={1200}
            className="max-w-[80vw] max-h-[85vh] object-contain select-none"
            draggable="false"
          />
        </div>
      </div>
      
      {/* Controls */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-black/30 backdrop-blur-sm p-2 rounded-full">
        <button onClick={goToPrev} disabled={currentIndex === 0} className="text-white disabled:text-white/30 text-2xl px-3 py-1">
          <i className="fas fa-chevron-left"></i>
        </button>
        <span className="text-white font-semibold">{currentIndex + 1} / {images.length}</span>
        <button onClick={goToNext} disabled={currentIndex === images.length - 1} className="text-white disabled:text-white/30 text-2xl px-3 py-1">
          <i className="fas fa-chevron-right"></i>
        </button>
        <button onClick={toggleFullscreen} className="text-white text-xl px-3 py-1">
          <i className={`fas ${isFullscreen ? 'fa-compress' : 'fa-expand'}`}></i>
        </button>
        {isFullscreen && (
          <button onClick={resetTransform} className="text-white text-xl px-3 py-1">
            <i className="fas fa-redo"></i>
          </button>
        )}
      </div>
    </div>
  );
}