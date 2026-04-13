// app/components/layout/IconMenu.js
"use client";

import { useAuth } from '../../context/AuthContext';
// Assuming you place the new files in a 'components/layout' subdirectory
import DesktopIconCarousel from './DesktopIconCarousel'; 
import MobileIconMenu from './MobileIconMenu';

export default function IconMenu() {
  const { user } = useAuth();
  const userRole = user?.role;
  
  return (
    <>
      {/* Mobile Menu (Visible only on small screens) */}
      <MobileIconMenu 
        userRole={userRole} 
        user={user} 
      />

      {/* Desktop Carousel (Visible only on large screens) */}
      <DesktopIconCarousel 
        userRole={userRole} 
        user={user} 
      />
    </>
  );
}