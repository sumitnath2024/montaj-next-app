"use client";

// 1. Import all three providers that the Navbar needs
import { AuthProvider } from "../context/AuthContext";
import { ModalProvider } from "../context/ModalContext";
import { CartProvider } from "../context/CartContext";

export function DigitalLibraryProviders({ children }) {
  return (
    // 2. Wrap the children in all three providers
    <AuthProvider>
      <CartProvider>
        <ModalProvider>
          {children}
        </ModalProvider>
      </CartProvider>
    </AuthProvider>
  );
}