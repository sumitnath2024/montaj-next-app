// app/components/CheckoutForm.js
"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { indianStates, getStateFromPin } from '../utils/pincodeUtils'; // We will create this utility file

export default function CheckoutForm({ setDeliveryDetails }) {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    landmark: '',
    pincode: '',
    state: ''
  });

  // Pre-fill form if user is logged in and has details
  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        phone: user.phone || '',
        address: user.address || '',
        landmark: '', // Landmark is usually not stored in user profile
        pincode: '',
        state: ''
      });
    }
  }, [user]);

  const handleChange = (e) => {
    const { id, value } = e.target;
    const newFormData = { ...formData, [id]: value };

    // Auto-select state when pincode is 6 digits
    if (id === 'pincode' && value.length === 6) {
      const state = getStateFromPin(value);
      if (state) {
        newFormData.state = state;
      }
    }
    
    setFormData(newFormData);
    setDeliveryDetails(newFormData); // Update parent component
  };

  return (
    <div>
      <h3 className="font-serif text-2xl font-semibold text-stone-800 mb-6 border-b pb-4">
        Delivery Details
      </h3>
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-stone-700">Receiver Name <span className="text-red-500">*</span></label>
            <input type="text" id="name" value={formData.name} onChange={handleChange} className="mt-1 block w-full rounded-md border-stone-300 shadow-sm" required />
          </div>
          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-stone-700">Mobile Number <span className="text-red-500">*</span></label>
            <input type="tel" id="phone" value={formData.phone} onChange={handleChange} className="mt-1 block w-full rounded-md border-stone-300 shadow-sm" required />
          </div>
        </div>
        <div>
          <label htmlFor="address" className="block text-sm font-medium text-stone-700">Full Address <span className="text-red-500">*</span></label>
          <textarea id="address" value={formData.address} onChange={handleChange} rows="3" className="mt-1 block w-full rounded-md border-stone-300 shadow-sm" required></textarea>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
                <label htmlFor="landmark" className="block text-sm font-medium text-stone-700">Nearest Landmark</label>
                <input type="text" id="landmark" value={formData.landmark} onChange={handleChange} className="mt-1 block w-full rounded-md border-stone-300 shadow-sm" />
            </div>
            <div>
                <label htmlFor="pincode" className="block text-sm font-medium text-stone-700">Pin Code <span className="text-red-500">*</span></label>
                <input type="text" id="pincode" value={formData.pincode} onChange={handleChange} maxLength="6" className="mt-1 block w-full rounded-md border-stone-300 shadow-sm" required />
            </div>
        </div>
        <div>
            <label htmlFor="state" className="block text-sm font-medium text-stone-700">State <span className="text-red-500">*</span></label>
            <select id="state" value={formData.state} onChange={handleChange} className="mt-1 block w-full rounded-md border-stone-300 shadow-sm" required>
                <option value="">-- Select State --</option>
                {indianStates.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
        </div>
      </div>
    </div>
  );
}
