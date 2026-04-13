// app/providers.js
"use client";

import { ModalProvider } from "./context/ModalContext";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";

// NO modal components are imported here.

export function Providers({ children }) {
  return (
    <AuthProvider>
      <CartProvider>
        <ModalProvider>
          {children}
          
          {/* NO modal components are rendered here. 
              This is handled inside ModalProvider now. */}

        </ModalProvider>
      </CartProvider>
    </AuthProvider>
  );
}