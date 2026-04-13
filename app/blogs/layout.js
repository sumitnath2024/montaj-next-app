import { DigitalLibraryProviders } from "./DigitalLibraryProviders";
import DigitalLibraryContent from "./DigitalLibraryContent";
import { Toaster } from 'react-hot-toast'; // <-- 1. IMPORT TOASTER

export default function DigitalLibraryLayout({ children }) {
  return (
    <DigitalLibraryProviders>
      
      {/* --- ADD THIS LINE --- */}
      <Toaster /> 
      {/* --- END --- */}

      <DigitalLibraryContent>
        {children}
      </DigitalLibraryContent>
    </DigitalLibraryProviders>
  );
}