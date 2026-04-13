// app/context/ModalContext.js
"use client";

// --- MODIFIED: Added isValidElement ---
import { createContext, useState, useContext, isValidElement } from 'react';

// 1. Import all your modal components.
import LoginModal from "../components/modals/LoginModal";
import RegisterModal from "../components/modals/RegisterModal";
import CartModal from "../components/modals/CartModal";
import SampleViewerModal from "../components/modals/SampleViewerModal";
import ResetPasswordModal from "../components/modals/ResetPasswordModal";
import ReviewModal from "../components/modals/ReviewModal";
import EditOrderModal from "../components/modals/EditOrderModal";
import SubItemsModal from "../components/modals/SubItemsModal";
import EpubDetailModal from "../components/modals/EpubDetailModal";
import BookDetailModal from "../components/modals/BookDetailModal";

// 2. Create a map to look up the modal components by name.
const modalComponents = {
  login: LoginModal,
  register: RegisterModal,
  cart: CartModal,
  sampleViewer: SampleViewerModal,
  resetPassword: ResetPasswordModal,
  review: ReviewModal,
  editOrder: EditOrderModal,
  subItems: SubItemsModal,
  epubDetail: EpubDetailModal,
  bookDetail: BookDetailModal,
};

// 3. Create the context.
const ModalContext = createContext();

// 4. Create the provider component.
export function ModalProvider({ children }) {
  const [modalType, setModalType] = useState(null);
  const [modalProps, setModalProps] = new useState({});

  const openModal = (type, props = {}) => {
    setModalType(type);
    setModalProps(props);
  };

  const closeModal = () => {
    setModalType(null);
    setModalProps({});
  };

  // --- MODIFIED: Updated Render Logic ---
  
  // Look up the component based on the current modalType.
  const RenderedModal = modalComponents[modalType];

  let modalToRender = null;

  if (RenderedModal) {
    // Case 1: modalType was a string (e.g., 'login'), and we found it.
    modalToRender = <RenderedModal {...modalProps} />;
  } else if (isValidElement(modalType)) {
    // Case 2: modalType was a React element (e.g., <ReaderChoiceComponent />)
    // We render it directly.
    modalToRender = modalType;
  }
  // --- End of Modification ---


  return (
    <ModalContext.Provider value={{ modalType, openModal, closeModal, modalProps }}>
      {children}

      {/* This now renders the modal from either Case 1 or Case 2.
        No wrapper divs are needed here; the modal component itself
        (e.g., LoginModal or ReaderChoiceComponent) handles its own styling.
      */}
      {modalToRender}

    </ModalContext.Provider>
  );
}

// 5. Create a custom hook for easy access to the context.
export const useModal = () => useContext(ModalContext);