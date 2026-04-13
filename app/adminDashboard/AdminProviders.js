// app/adminDashboard/AdminProviders.js
"use client";

// Import required providers
import { AuthProvider } from "../context/AuthContext";
// 🚨 NEW: Import the ModalProvider
import { ModalProvider } from "../context/ModalContext"; 

export function AdminProviders({ children }) {
  return (
    // 🚨 FIX: Wrap the entire admin section with the ModalProvider
    <AuthProvider>
      <ModalProvider> 
        {children}
      </ModalProvider>
    </AuthProvider>
  );
}