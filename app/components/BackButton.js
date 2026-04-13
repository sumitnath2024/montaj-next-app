// app/components/BackButton.js
'use client';

import { useRouter } from 'next/navigation';

export default function BackButton({ children, className }) {
  const router = useRouter();

  const handleBack = () => {
    router.back();
  };

  return (
    <button 
      onClick={handleBack}
      className={className}
    >
      {children}
    </button>
  );
}