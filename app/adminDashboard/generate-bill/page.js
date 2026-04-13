// app/admin/generate-bill/page.js
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../../../firebase/config';
import {
    collection, doc, getDoc, getDocs, addDoc, updateDoc,
    query, where, orderBy, limit, serverTimestamp, increment
} from "firebase/firestore";
import Select from 'react-select';
import CreatableSelect from 'react-select/creatable';
import CryptoJS from 'crypto-js';
import { useModal } from '../../context/ModalContext';

// ====================================================================
//  Helper Functions
// ====================================================================

async function calculateDerivedItemStock(item) {
    if (item.type !== 'derived' || !item.subItems) return 0;
    let minQty = Infinity;
    for (const sub of item.subItems) {
        const collName = sub.collection || { 'Food': 'food_inventory', 'Merchandise': 'merchandise_inventory' }[sub.category];
        if (!collName) return 0;
        
        const subItemRef = doc(db, collName, sub.itemId);
        const subItemSnap = await getDoc(subItemRef);
        
        if (!subItemSnap.exists() || subItemSnap.data().quantity === undefined) return 0;
        
        const possibleQty = Math.floor(subItemSnap.data().quantity / sub.qty);
        if (possibleQty < minQty) minQty = possibleQty;
    }
    return minQty === Infinity ? 0 : minQty;
}

async function adjustSubItemStocks(item, qtySold) {
    if (item.type !== 'derived' || !item.subItems) return;
    for (const sub of item.subItems) {
        const collName = sub.collection || { 'Food': 'food_inventory', 'Merchandise': 'merchandise_inventory' }[sub.category];
        if (!collName) continue;

        const subItemRef = doc(db, collName, sub.itemId);
        await updateDoc(subItemRef, {
            quantity: increment(-(sub.qty * qtySold))
        });
    }
}


// ====================================================================
//  Main Page Component
// ====================================================================
export default function GenerateBillPage() {
    const { openModal } = useModal();
    const today = new Date().toISOString().slice(0, 10);

    // === STATE MANAGEMENT ===
    const [customers, setCustomers] = useState([]);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [customerDetails, setCustomerDetails] = useState({ name: '', address: '' });
    const [lastBillRating, setLastBillRating] = useState(0);
    const [currentBillRating, setCurrentBillRating] = useState('');
    const [billDate, setBillDate] = useState(today);
    const [categories, setCategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [itemsForCategory, setItemsForCategory] = useState([]);
    const [selectedItem, setSelectedItem] = useState(null);
    const [itemQty, setItemQty] = useState(1);
    const [isManualEntryVisible, setIsManualEntryVisible] = useState(false);
    const [manualItem, setManualItem] = useState({ name: '', price: '', qty: 1, uom: 'pcs', discount: 0, cgst: 0, igst: 0 });
    const [billLines, setBillLines] = useState([]);
    const [extraDiscount, setExtraDiscount] = useState(0);
    const [lastSavedBillNo, setLastSavedBillNo] = useState(null);
    const [billSearchOptions, setBillSearchOptions] = useState([]);
    const [searchedBillDetails, setSearchedBillDetails] = useState(null);
    const [isSaving, setIsSaving] = useState(false);

    const grandTotal = useMemo(() => {
        return billLines.reduce((total, line) => total + line.lineTotal, 0);
    }, [billLines]);

    // === DATA FETCHING & SIDE EFFECTS ===

    useEffect(() => {
        const fetchInitialData = async () => {
            const custQuery = query(collection(db, 'customers'), orderBy('phone'));
            const custSnap = await getDocs(custQuery);
            setCustomers(custSnap.docs.map(d => ({ value: d.data().phone, label: d.data().phone, ...d.data() })));
            
            const catQuery = query(collection(db, 'categories'), orderBy('name'));
            const catSnap = await getDocs(catQuery);
            setCategories(catSnap.docs.map(d => ({ value: d.id, label: d.data().name, ...d.data() })));
            
            const billQuery = query(collection(db, 'bills'), orderBy('createdAt', 'desc'), limit(50));
            const billSnap = await getDocs(billQuery);
            setBillSearchOptions(billSnap.docs.map(d => {
                const bill = d.data();
                const dateStr = bill.createdAt?.toDate?.().toLocaleString('en-IN') || "Unknown time";
                return { value: bill.billNo, label: `${bill.billNo} – ${dateStr}` };
            }));
        };
        fetchInitialData();
    }, []);

    useEffect(() => {
        const fetchItems = async () => {
            if (!selectedCategory) {
                setItemsForCategory([]);
                setIsManualEntryVisible(false);
                return;
            }

            setIsManualEntryVisible(selectedCategory.label === 'Books');

            const collName = { 'Books': 'book_inventory', 'Food': 'food_inventory', 'Merchandise': 'merchandise_inventory' }[selectedCategory.label];
            if (!collName) return;

            const itemsQuery = query(collection(db, collName), orderBy('name'));
            const itemsSnap = await getDocs(itemsQuery);
            
            const itemsData = await Promise.all(itemsSnap.docs.map(async d => {
                const v = d.data();
                const stock = v.type === 'derived' ? await calculateDerivedItemStock(v) : (v.quantity || 0);
                const label = collName === 'book_inventory' ? `${v.ename} – ${v.eauthor}` : v.name;
                return { 
                    value: d.id, 
                    label, 
                    stock, 
                    thumb: v.coverUrl || v.imageUrl || null, 
                    type: v.type || 'non_derived',
                    ...v 
                };
            }));
            setItemsForCategory(itemsData);
        };
        fetchItems();
    }, [selectedCategory]);

    useEffect(() => {
        setBillLines(currentLines => currentLines.map(line => {
            const base = line.sellPrice * (1 - (line.discount || 0) / 100);
            const afterExtra = base * (1 - (extraDiscount || 0) / 100);
            const taxed = afterExtra * (1 + (line.cgst || 0) / 100 + (line.igst || 0) / 100);
            return { ...line, lineTotal: taxed * line.quantity };
        }));
    }, [extraDiscount]);
    
    // === HANDLER FUNCTIONS ===

    const handleCustomerChange = (selectedOption) => {
        setSelectedCustomer(selectedOption);
        if (selectedOption && selectedOption.__isNew__) {
            setCustomerDetails({ name: '', address: '' });
            setLastBillRating(0);
        } else if (selectedOption) {
            setCustomerDetails({ name: selectedOption.name || '', address: selectedOption.address || '' });
            setLastBillRating(selectedOption.lastBillRating || 0);
        } else {
            setCustomerDetails({ name: '', address: '' });
            setLastBillRating(0);
        }
    };

    const handleAddItemToBill = () => {
        if (!selectedItem || !itemQty || itemQty <= 0) {
            alert('Please select an item and a valid quantity.');
            return;
        }
        if (itemQty > selectedItem.stock) {
            alert(`Warning: Requested quantity (${itemQty}) exceeds available stock (${selectedItem.stock}).`);
        }

        const base = selectedItem.sellPrice * (1 - (selectedItem.discount || 0) / 100);
        const afterExtra = base * (1 - (extraDiscount || 0) / 100);
        const taxed = afterExtra * (1 + (selectedItem.cgst || 0) / 100 + (selectedItem.igst || 0) / 100);
        const lineTotal = taxed * parseInt(itemQty, 10);
        
        setBillLines([...billLines, {
            ...selectedItem,
            id: selectedItem.value,
            text: selectedItem.label,
            quantity: parseInt(itemQty, 10),
            lineTotal,
            uom: selectedItem.uom || 'pcs',
            coll: { 'Books': 'book_inventory', 'Food': 'food_inventory', 'Merchandise': 'merchandise_inventory' }[selectedCategory.label],
        }]);

        setSelectedItem(null);
        setItemQty(1);
    };

    const handleAddManualItemToBill = () => {
        if (!manualItem.name || !manualItem.price || !manualItem.qty) {
            alert('Please fill Name, Price, and Quantity for the manual item.');
            return;
        }

        const price = parseFloat(manualItem.price);
        const qty = parseInt(manualItem.qty, 10);
        if (isNaN(price) || price < 0 || isNaN(qty) || qty <= 0) {
            alert('Please enter a valid, non-negative Price and a Quantity of at least 1.');
            return;
        }
        
        const base = price * (1 - (manualItem.discount || 0) / 100);
        const afterExtra = base * (1 - (extraDiscount || 0) / 100);
        const taxed = afterExtra * (1 + (manualItem.cgst || 0) / 100 + (manualItem.igst || 0) / 100);
        const lineTotal = taxed * qty;

        setBillLines([...billLines, {
            isManual: true,
            id: `manual_${Date.now()}`,
            text: manualItem.name,
            quantity: qty,
            sellPrice: price,
            uom: manualItem.uom || 'pcs',
            discount: parseFloat(manualItem.discount) || 0,
            cgst: parseFloat(manualItem.cgst) || 0,
            igst: parseFloat(manualItem.igst) || 0,
            lineTotal,
        }]);
        setManualItem({ name: '', price: '', qty: 1, uom: 'pcs', discount: 0, cgst: 0, igst: 0 });
    };

    const handleRemoveItem = (indexToRemove) => {
        setBillLines(billLines.filter((_, index) => index !== indexToRemove));
    };

    const handleSaveBill = async () => {
        const phone = selectedCustomer?.value || "";
        const customerName = customerDetails.name || "";
        const customerAddress = customerDetails.address || "";

        if (!phone || !customerName || !billDate || billLines.length === 0) {
            alert('Please fill all customer details, date, and add at least one item.');
            return;
        }
        
        setIsSaving(true);
        const billNo = 'BILL' + Date.now().toString().slice(-6);

        try {
            // ✅ SANITIZATION: Firestore fails on undefined. We map undefined to null or empty values.
            const sanitizedLines = billLines.map(line => ({
                id: line.id || "",
                text: line.text || "Unnamed Item",
                quantity: line.quantity || 0,
                uom: line.uom || "pcs",
                sellPrice: line.sellPrice || 0,
                discount: line.discount || 0,
                cgst: line.cgst || 0,
                igst: line.igst || 0,
                lineTotal: line.lineTotal || 0,
                isManual: line.isManual || false,
                type: line.type || 'non_derived',
                coll: line.coll || null 
            }));

            const billData = {
                billNo,
                customer: { 
                    phone, 
                    name: customerName, 
                    address: customerAddress 
                },
                date: billDate,
                lines: sanitizedLines,
                extraDiscount: parseFloat(extraDiscount) || 0,
                grandTotal: grandTotal || 0,
                createdAt: serverTimestamp(),
            };

            await addDoc(collection(db, 'bills'), billData);

            const custQuery = query(collection(db, 'customers'), where('phone', '==', phone), limit(1));
            const custSnap = await getDocs(custQuery);
            const ratingUpdate = currentBillRating ? { lastBillRating: parseInt(currentBillRating, 10) } : {};

            if (custSnap.empty) {
                await addDoc(collection(db, 'customers'), { 
                    phone, 
                    name: customerName, 
                    address: customerAddress, 
                    ...ratingUpdate 
                });
            } else {
                await updateDoc(doc(db, 'customers', custSnap.docs[0].id), {
                    name: customerName,
                    address: customerAddress,
                    ...ratingUpdate
                });
            }

            for (const line of billLines) {
                if (!line.isManual && line.coll) {
                    if (line.type === 'derived') {
                        await adjustSubItemStocks(line, line.quantity);
                    } else {
                        const itemRef = doc(db, line.coll, line.id);
                        await updateDoc(itemRef, { quantity: increment(-line.quantity) });
                    }
                }
            }

            setLastSavedBillNo(billNo);
            alert(`Bill ${billNo} saved successfully!`);
        } catch (error) {
            console.error("Error saving bill: ", error);
            alert('Failed to save bill. See console for details.');
        } finally {
            setIsSaving(false);
        }
    };

    const handlePrintOrShare = (billNumber, action) => {
        if (!billNumber) {
            alert(`Please ${action === 'print' ? 'save' : 'select'} a bill first.`);
            return;
        }
        const secretKey = "montajSecret";
        const encrypted = CryptoJS.AES.encrypt(billNumber, secretKey).toString();
        const base64 = btoa(encrypted).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
        
        const baseUrl = window.location.origin;
        const url = `${baseUrl}/bill/${base64}`;
        
        window.open(url, '_blank');
    };
    
    const handleWhatsApp = async () => {
        if (!lastSavedBillNo) {
             alert('Please save the bill before sharing via WhatsApp.');
             return;
        }
        const phone = selectedCustomer?.value;
        const secretKey = "montajSecret";
        const encrypted = CryptoJS.AES.encrypt(lastSavedBillNo, secretKey).toString();
        const base64 = btoa(encrypted).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
        
        const baseUrl = window.location.origin;
        const billUrl = `${baseUrl}/bill/${base64}`;

        let message = `🧾 *ব্যাঞ্জনবর্ন  বুক ক্যাফে *\n`;
        message += `*Bill No:* ${lastSavedBillNo}\n`;
        message += `*Name:* ${customerDetails.name}\n`;
        message += `*Phone:* ${phone}\n`;
        message += `*Address:* ${customerDetails.address}\n`;
        message += `*Date:* ${billDate}\n\n*Items:*\n`;
        
        billLines.forEach((ln, i) => {
            message += `${i + 1}. ${ln.text}\n  Qty: ${ln.quantity} ${ln.uom || 'pcs'} @ ₹${ln.sellPrice.toFixed(2)}\n`;
            message += `  Line Total: ₹${ln.lineTotal.toFixed(2)}\n\n`;
        });
        
        if (extraDiscount > 0) {
            message += `*Extra Discount:* ${extraDiscount}% applied to all items\n`;
        }
        
        message += `*Grand Total: ₹${grandTotal.toFixed(2)}*\n\n`;
        message += `📎 View/download bill: ${billUrl}`;

        const whatsappUrl = `https://api.whatsapp.com/send?phone=91${phone}&text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');
    };

    const handleSearchSelect = async (selectedBill) => {
        if (!selectedBill) {
            setSearchedBillDetails(null);
            return;
        }
        const q = query(collection(db, 'bills'), where('billNo', '==', selectedBill.value), limit(1));
        const snap = await getDocs(q);
        if (!snap.empty) {
            setSearchedBillDetails(snap.docs[0].data());
        }
    };

    const handleReset = () => {
        setSelectedCustomer(null);
        setCustomerDetails({ name: '', address: '' });
        setLastBillRating(0);
        setCurrentBillRating('');
        setBillDate(today);
        setBillLines([]);
        setExtraDiscount(0);
        setSelectedCategory(null);
        setSelectedItem(null);
        setItemQty(1);
        setLastSavedBillNo(null);
        setIsSaving(false);
        setSearchedBillDetails(null);
    };
    
    const renderStarRating = (rating) => '★★★★★☆☆☆☆☆'.slice(5 - (rating || 0), 10 - (rating || 0));

    // === JSX Rendering ===
    return (
        <div className="container mx-auto p-4 space-y-6">
            <h1 className="text-3xl font-bold">🧾 Generate Bill</h1>

            {/* Customer Form */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-white rounded-lg shadow">
                <div className="md:col-span-1">
                    <label className="block text-sm font-medium text-gray-700">Phone No.</label>
                    <CreatableSelect isClearable options={customers} value={selectedCustomer} onChange={handleCustomerChange} placeholder="Select or enter phone..." />
                </div>
                <div><label className="block text-sm font-medium text-gray-700">Customer Name</label><input type="text" value={customerDetails.name} onChange={e => setCustomerDetails({...customerDetails, name: e.target.value})} className="mt-1 w-full p-2 border rounded"/></div>
                <div><label className="block text-sm font-medium text-gray-700">Address</label><input type="text" value={customerDetails.address} onChange={e => setCustomerDetails({...customerDetails, address: e.target.value})} className="mt-1 w-full p-2 border rounded"/></div>
                <div>
                    <label className="block text-sm font-medium text-gray-700">Last Rating</label>
                    <div className="flex items-center gap-4 mt-1">
                        <div className="text-2xl text-yellow-400">{renderStarRating(lastBillRating)}</div>
                        <a 
                            href="https://www.google.com/maps" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-sm text-blue-600 hover:underline"
                        >
                            View on Google Maps
                        </a>
                    </div>
                </div>
                <div><label className="block text-sm font-medium text-gray-700">Current Bill Rating</label><input type="number" min="1" max="5" value={currentBillRating} onChange={e => setCurrentBillRating(e.target.value)} placeholder="1 to 5" className="mt-1 w-full p-2 border rounded"/></div>
                <div><label className="block text-sm font-medium text-gray-700">Bill Date</label><input type="date" value={billDate} onChange={e => setBillDate(e.target.value)} className="mt-1 w-full p-2 border rounded"/></div>
            </div>

            {/* Add Item from DB */}
            <div className="bg-white p-4 rounded-lg shadow">
                 <h2 className="text-xl font-semibold mb-4">Add Item from Database</h2>
                 <div className="grid grid-cols-1 md:grid-cols-6 gap-4 items-end">
                    <div className="md:col-span-2"><Select options={categories} value={selectedCategory} onChange={setSelectedCategory} placeholder="Select Category..." /></div>
                    <div className="md:col-span-3"><Select options={itemsForCategory} value={selectedItem} onChange={setSelectedItem} placeholder="Select Item..." formatOptionLabel={({ label, stock, thumb }) => (
                        <div className="flex items-center"><img src={thumb || 'https://placehold.co/30'} alt="" className="w-8 h-8 mr-2 rounded object-cover"/><div className="flex flex-col"><span>{label}</span><small className="text-gray-500">Stock: {stock}</small></div></div>
                    )} /></div>
                    <div><input type="number" value={itemQty} onChange={e => setItemQty(e.target.value)} min="1" className="w-full p-2 border rounded"/></div>
                    <div className="md:col-start-6"><button onClick={handleAddItemToBill} className="bg-green-500 text-white font-bold py-2 px-4 rounded w-full">Add to Bill</button></div>
                 </div>
            </div>
            
            {/* Add Manual Item */}
            {isManualEntryVisible && (
                <div className="bg-blue-50 p-4 rounded-lg shadow">
                    <h2 className="text-xl font-semibold mb-4 text-blue-800">Add Manual Item (Not in Database)</h2>
                    <div className="grid grid-cols-2 md:grid-cols-8 gap-3 items-end">
                        <div className="md:col-span-2"><label className="text-sm">Name</label><input value={manualItem.name} onChange={e => setManualItem({...manualItem, name: e.target.value})} type="text" className="w-full p-2 border rounded"/></div>
                        <div><label className="text-sm">Price (₹)</label><input value={manualItem.price} onChange={e => setManualItem({...manualItem, price: e.target.value})} type="number" className="w-full p-2 border rounded"/></div>
                        <div><label className="text-sm">Qty</label><input value={manualItem.qty} onChange={e => setManualItem({...manualItem, qty: e.target.value})} type="number" min="1" className="w-full p-2 border rounded"/></div>
                        <div><label className="text-sm">UOM</label><input value={manualItem.uom} onChange={e => setManualItem({...manualItem, uom: e.target.value})} type="text" className="w-full p-2 border rounded"/></div>
                        <div><label className="text-sm">Disc %</label><input value={manualItem.discount} onChange={e => setManualItem({...manualItem, discount: e.target.value})} type="number" className="w-full p-2 border rounded"/></div>
                        <div><label className="text-sm">CGST %</label><input value={manualItem.cgst} onChange={e => setManualItem({...manualItem, cgst: e.target.value})} type="number" className="w-full p-2 border rounded"/></div>
                        <div><label className="text-sm">IGST %</label><input value={manualItem.igst} onChange={e => setManualItem({...manualItem, igst: e.target.value})} type="number" className="w-full p-2 border rounded"/></div>
                        <div className="md:col-span-8 md:col-start-7"><button onClick={handleAddManualItemToBill} className="bg-blue-500 text-white font-bold py-2 px-4 rounded w-full mt-4">Add Manual Item</button></div>
                    </div>
                </div>
            )}

            {/* Bill Details Table */}
            <div>
                <h2 className="text-xl font-semibold mb-2">📋 Bill Details</h2>
                <div className="overflow-x-auto bg-white rounded shadow">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-100"><tr>{['#', 'Name', 'Qty', 'UOM', 'Price', 'Disc %', 'CGST %', 'IGST %', 'Line Total', 'Action'].map(h => <th key={h} className="p-2 border-b text-left">{h}</th>)}</tr></thead>
                        <tbody>
                            {billLines.length > 0 ? billLines.map((line, index) => (
                                <tr key={line.id || index}>
                                    <td className="p-2 border-b">{index + 1}</td>
                                    <td className="p-2 border-b">{line.text}</td>
                                    <td className="p-2 border-b">{line.quantity}</td>
                                    <td className="p-2 border-b">{line.uom}</td>
                                    <td className="p-2 border-b">₹{(line.sellPrice || 0).toFixed(2)}</td>
                                    <td className="p-2 border-b">{(line.discount || 0)}%</td>
                                    <td className="p-2 border-b">{(line.cgst || 0)}%</td>
                                    <td className="p-2 border-b">{(line.igst || 0)}%</td>
                                    <td className="p-2 border-b font-semibold">₹{(line.lineTotal || 0).toFixed(2)}</td>
                                    <td className="p-2 border-b"><button onClick={() => handleRemoveItem(index)} className="text-red-600 hover:underline">Remove</button></td>
                                </tr>
                            )) : (
                                <tr><td colSpan="10" className="p-4 text-center text-gray-500">No items added to the bill yet.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Totals & Actions */}
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 p-4 bg-white rounded-lg shadow">
                 <div><label>Extra Discount (%) on all items</label><input type="number" value={extraDiscount} onChange={e => setExtraDiscount(e.target.value)} min="0" className="w-32 p-2 border rounded"/></div>
                <h3 className="text-2xl font-bold">Total: ₹{grandTotal.toFixed(2)}</h3>
                <div className="flex flex-wrap gap-2">
                    <button onClick={handleSaveBill} disabled={isSaving} className="bg-blue-600 text-white font-bold py-2 px-4 rounded hover:bg-blue-700 disabled:bg-blue-300">{isSaving ? 'Saving...' : 'Save Bill'}</button>
                    <button onClick={() => handlePrintOrShare(lastSavedBillNo, 'print')} disabled={!lastSavedBillNo} className="bg-gray-600 text-white font-bold py-2 px-4 rounded hover:bg-gray-700 disabled:opacity-50">Print</button>
                    <button onClick={handleWhatsApp} disabled={!lastSavedBillNo} className="bg-green-600 text-white font-bold py-2 px-4 rounded hover:bg-green-700 disabled:opacity-50">WhatsApp</button>
                    <button onClick={handleReset} className="bg-yellow-500 text-white font-bold py-2 px-4 rounded hover:bg-yellow-600">New Bill</button>
                </div>
            </div>

            {/* View Bill */}
            <div className="p-4 bg-white rounded-lg shadow">
                <h2 className="text-xl font-semibold mb-4">🔍 View Bill</h2>
                <div className="flex gap-2">
                    <div className="flex-grow"><Select options={billSearchOptions} isClearable onChange={handleSearchSelect} placeholder="Search recent bills..." /></div>
                    <button onClick={() => handlePrintOrShare(searchedBillDetails?.billNo, 'search')} disabled={!searchedBillDetails} className="bg-teal-500 text-white font-bold py-2 px-4 rounded hover:bg-teal-600 disabled:opacity-50">Print Search</button>
                </div>
                {searchedBillDetails && (
                    <div className="mt-4 border-t pt-4 text-sm">
                        <h3 className="font-bold text-lg mb-2">Bill {searchedBillDetails.billNo}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1 mb-4">
                            <p><strong>Name:</strong> {searchedBillDetails.customer?.name}</p>
                            <p><strong>Phone:</strong> {searchedBillDetails.customer?.phone}</p>
                            <p className="md:col-span-2"><strong>Address:</strong> {searchedBillDetails.customer?.address}</p>
                            <p><strong>Date:</strong> {searchedBillDetails.date}</p>
                            <p><strong>Extra Discount:</strong> {searchedBillDetails.extraDiscount || 0}%</p>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm border-collapse border">
                                <thead className="bg-gray-100">
                                    <tr>
                                        {['#', 'Name', 'Qty', 'UOM', 'Price', 'Disc %', 'CGST %', 'IGST %', 'Total'].map(h => 
                                            <th key={h} className="p-2 border text-left">{h}</th>
                                        )}
                                    </tr>
                                </thead>
                                <tbody>
                                    {searchedBillDetails.lines.map((line, index) => (
                                        <tr key={index}>
                                            <td className="p-2 border">{index + 1}</td>
                                            <td className="p-2 border">{line.text}</td>
                                            <td className="p-2 border">{line.quantity}</td>
                                            <td className="p-2 border">{line.uom || 'pcs'}</td>
                                            <td className="p-2 border">₹{(line.sellPrice || 0).toFixed(2)}</td>
                                            <td className="p-2 border">{line.discount || 0}%</td>
                                            <td className="p-2 border">{line.cgst || 0}%</td>
                                            <td className="p-2 border">{line.igst || 0}%</td>
                                            <td className="p-2 border font-semibold">₹{(line.lineTotal || 0).toFixed(2)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr className="font-bold bg-gray-50">
                                        <td colSpan="8" className="p-2 border text-right">Grand Total:</td>
                                        <td className="p-2 border">₹{(searchedBillDetails.grandTotal || 0).toFixed(2)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}