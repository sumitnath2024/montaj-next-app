// app/operatorDashboard/OperatorProviders.js
"use client";

// Import required providers
import { AuthProvider } from "../context/AuthContext";
import { ModalProvider } from "../context/ModalContext"; 

// 🚩 CHANGED: Renamed component
export function OperatorProviders({ children }) {
  return (
    <AuthProvider>
      <ModalProvider> 
        {children}
      </ModalProvider>
    </AuthProvider>
  );
}