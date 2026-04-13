import { DigitalLibraryProviders } from "./DigitalLibraryProviders";
import DigitalLibraryContent from "./DigitalLibraryContent";

export default function DigitalLibraryLayout({ children }) {
  return (
    <DigitalLibraryProviders>
      <DigitalLibraryContent>
        {children}
      </DigitalLibraryContent>
    </DigitalLibraryProviders>
  );
}