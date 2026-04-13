import { Suspense } from 'react';
import Reader from './reader';

// This is a Server Component
export default function Page() {
  const loadingSpinner = (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      fontFamily: 'sans-serif',
      fontSize: '1.2rem'
    }}>
      📚 Loading Reader...
    </div>
  );

  return (
    <Suspense fallback={loadingSpinner}>
      <Reader />
    </Suspense>
  );
}