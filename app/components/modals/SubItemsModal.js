// app/components/modals/SubItemsModal.js
"use client";

// CORRECTED: Ensure this path is correct and standardized
import { useModal } from '../../context/ModalContext';

export default function SubItemsModal() {
  const { modalType, modalProps, closeModal } = useModal();
  
  // This modal only shows if the type is 'viewSubItems'
  if (modalType !== 'viewSubItems') return null;

  const { subItems = [], itemName = 'Item' } = modalProps;

  return (
    <div onClick={closeModal} className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl shadow-2xl w-full max-w-2xl">
        <div className="flex items-center justify-between p-4 border-b border-stone-200">
          <h2 className="font-serif text-xl font-semibold text-stone-800">Sub-Items for {itemName}</h2>
          <button onClick={closeModal} className="text-stone-400 hover:text-stone-800"><i className="fas fa-times text-xl"></i></button>
        </div>
        <div className="p-6">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-100"><th className="p-2 border">Category</th><th className="p-2 border">Item</th><th className="p-2 border">Qty</th><th className="p-2 border">UOM</th></tr>
              </thead>
              <tbody>
                {subItems.length > 0 ? subItems.map((item, index) => (
                  <tr key={index}>
                    <td className="p-2 border">{item.category}</td>
                    <td className="p-2 border">{item.itemName}</td>
                    <td className="p-2 border">{item.qty}</td>
                    <td className="p-2 border">{item.uom}</td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="4" className="p-4 text-center text-stone-500">No sub-items found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}