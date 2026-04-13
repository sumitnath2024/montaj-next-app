'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { db, auth } from '../../../../firebase/config'; // Adjusted path for nesting
import { doc, getDoc } from 'firebase/firestore'; // CHANGED: We only need doc and getDoc
import { onAuthStateChanged } from 'firebase/auth';

// --- NEW: Helper function (Copied from your ManageBillComponent) ---
// This ensures the line totals are calculated IDENTICALLY to the admin panel.
const getLineTotal = (item) => {
    // Use 'quantity' (from billedItems)
    const quantity = parseInt(item.quantity, 10) || 0; 
    const price = parseFloat(item.price) || 0;
    const discountPercent = parseFloat(item.discount) || 0;
    const cgstPercent = parseFloat(item.cgst) || 0;
    const igstPercent = parseFloat(item.igst) || 0;
    
    const discountAmount = price * (discountPercent / 100);
    const taxableAmount = price - discountAmount;
    const cgstAmount = taxableAmount * (cgstPercent / 100);
    const igstAmount = taxableAmount * (igstPercent / 100);
    const finalUnitPrice = taxableAmount + cgstAmount + igstAmount;
    
    // This will correctly return 0 if quantity is 0
    return finalUnitPrice * quantity;
};

// --- CORRECTED: Order Slip Sub-Component ---
// This component now reads the correct, pre-calculated totals
// from the order object that your admin panel saved.
function OrderSlip({ order }) {
    if (!order) return null;

    let dateStr = "—";
    if (order.createdAt) {
        const d = order.createdAt.toDate ? order.createdAt.toDate() : new Date();
        dateStr = d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
    }

    // --- ALL CALCULATIONS BELOW ARE CORRECTED ---

    // A bill slip MUST display the 'billedItems'.
    // This array has the updated quantities (e.g., Qty: 0) from your admin panel.
    const itemsToDisplay = order.billedItems || order.items || [];
    
    // Calculate Subtotal (base price * billed quantity) for display
    const subtotal = itemsToDisplay.reduce((sum, item) => {
        const quantity = parseInt(item.quantity, 10) || 0;
        const price = parseFloat(item.price) || 0;
        return sum + (price * quantity);
    }, 0);

    const deliveryCharge = order.deliveryCharge || 0;
    
    // READ the final totals directly from the order document.
    // Your ManageBillComponent already saved these.
    const grandTotal = order.billTotal || 0;
    const amountPaid = order.totalPaid || 0;
    // Use nullish coalescing (??) to correctly show 0 if amountDue is 0
    const amountDue = order.billAmountDue ?? 0;

    return (
        <div className="text-start">
            {/* Show Bill Number */}
            {order.billNumber && (
                <div className="mb-3 p-2 bg-success-light border border-success rounded">
                    <strong>Bill Number:</strong> <span className="fw-bold text-dark">{order.billNumber}</span>
                </div>
            )}
            
            <div className="mb-3">
                <strong>Order No:</strong> <span className="text-success">{order.orderNumber || order.id}</span><br />
                <strong>Date & Time:</strong> {dateStr}<br />
                <strong>Payment Status:</strong> <span className="fw-bold text-success">{order.paymentStatus}</span><br />
                <strong>Transaction ID:</strong> {order.transactionId}
            </div>
            <div className="mb-3 border rounded-3 p-2 bg-light">
                <b>Receiver Details:</b><br />
                <b>Name:</b> {order.receiver?.name || ""}<br />
                <b>Address:</b> {order.receiver?.address || ""}<br />
                <b>Phone:</b> {order.receiver?.phone || ""}<br />
                <b>State:</b> {order.receiver?.state || ""}<br />
                <b>Pincode:</b> {order.receiver?.pincode || ""}
            </div>
            <div className="mb-2"><strong>Items Ordered:</strong></div>
            
            <table className="table table-bordered align-middle" style={{ fontSize: '0.9em' }}>
                <thead className="table-light">
                    <tr>
                        <th className="text-center" style={{width: '25px'}}>#</th>
                        <th className="text-start">Product</th>
                        <th className="text-center">Qty</th>
                        <th className="text-center">Price</th>
                        <th className="text-center">Disc%</th>
                        <th className="text-center">CGST%</th>
                        <th className="text-center">IGST%</th>
                        <th className="text-center">Total</th>
                    </tr>
                </thead>
                <tbody>
                    {/* We map over itemsToDisplay (which is order.billedItems) */}
                    {itemsToDisplay.map((item, i) => (
                        <tr key={item.bookId || i}>
                            <td className="text-center">{i + 1}</td>
                            <td className="text-start">{item.name}</td>
                            
                            {/* UPDATED: Show the 'quantity' from billedItems */}
                            <td className="text-center">{item.quantity}</td>
                            
                            <td className="text-center">₹{item.price.toFixed(2)}</td>
                            <td className="text-center">{item.discount || 0}%</td>
                            <td className="text-center">{item.cgst || 0}%</td>
                            <td className="text-center">{item.igst || 0}%</td>
                            
                            {/* UPDATED: Use the getLineTotal helper function */}
                            {/* This will now correctly show ₹0.00 for quantity 0 */}
                            <td className="text-center">₹{getLineTotal(item).toFixed(2)}</td> 
                        </tr>
                    ))}
                </tbody>
                
                {/* This footer now reads the correct, pre-calculated totals */}
                <tfoot style={{ fontSize: '1.1em' }}>

                    <tr>
                        <td colSpan="6" className="border-0"></td>
                        <td className="text-end border-0" style={{whiteSpace: 'nowrap'}}><strong>Delivery Charge:</strong></td>
                        <td className="text-center border-0" style={{whiteSpace: 'nowrap'}}>₹{Number(deliveryCharge).toFixed(2)}</td>
                    </tr>
                    <tr className="border-top">
                        <td colSpan="6" className="border-0"></td>
                        <td className="text-end border-0" style={{whiteSpace: 'nowrap'}}><strong>Grand Total:</strong></td>
                        <td className="text-center border-0" style={{whiteSpace: 'nowrap'}}><strong>₹{grandTotal.toFixed(2)}</strong></td>
                    </tr>
                    
                    <tr className="text-success">
                        <td colSpan="6" className="border-0"></td>
                        <td className="text-end border-0" style={{whiteSpace: 'nowrap'}}><strong>Amount Paid:</strong></td>
                        <td className="text-center border-0" style={{whiteSpace: 'nowrap'}}><strong>₹{amountPaid.toFixed(2)}</strong></td>
                    </tr>
                    <tr className="text-danger fw-bold">
                        <td colSpan="6" className="border-0"></td>
                        <td className="text-end border-0" style={{whiteSpace: 'nowrap'}}><strong>Amount Due:</strong></td>
                        <td className="text-center border-0" style={{whiteSpace: 'nowrap'}}><strong>₹{amountDue.toFixed(2)}</strong></td>
                    </tr>
                </tfoot>
            </table>
        </div>
    );
}


// --- CORRECTED: Main Page Component ---
export default function PrintBillPage() {
    const params = useParams();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    // 1. Authenticate the user (This was fine)
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            setAuthLoading(false);
            if (!currentUser) {
                setLoading(false);
                setErrorMsg("You must be logged in to view this page.");
            }
        });
        return () => unsubscribe();
    }, []);

    // 2. Fetch the order data (This is now corrected)
    useEffect(() => {
        if (authLoading) return; // Wait for auth check
        
        if (!user) {
            setErrorMsg("Please log in to view this bill.");
            setLoading(false);
            return;
        }

        // --- FIX #1: Read 'orderId' from params, not 'billId' ---
        const { orderId } = params;
        if (!orderId) {
            setErrorMsg("No Order ID provided in the URL.");
            setLoading(false);
            return;
        }

        // --- FIX #2: Use getDoc for a direct, faster fetch ---
        const fetchOrder = async () => {
            setLoading(true);
            try {
                // Get a direct reference to the order document
                const orderRef = doc(db, 'orders', orderId);
                const docSnap = await getDoc(orderRef);

                if (!docSnap.exists()) {
                    setErrorMsg("No order could be found for this ID.");
                    setOrder(null);
                } else {
                    const orderData = docSnap.data();

                    // --- FIX #3: Added Security Check ---
                    // Ensure the logged-in user is the one who owns this order
                    if (orderData.userId !== user.uid) {
                        setErrorMsg("You do not have permission to view this bill.");
                        setOrder(null);
                    } else {
                        // Success!
                        setOrder({ id: docSnap.id, ...orderData });
                        setErrorMsg('');
                    }
                }
            } catch (err) {
                console.error("Error fetching order by ID:", err);
                setErrorMsg("An error occurred while fetching the bill data.");
                setOrder(null);
            }
            setLoading(false);
        };

        fetchOrder();

    }, [params, user, authLoading]); // Rerun if params or user change

    // 3. Effect for handling print-specific styles (This was fine)
    useEffect(() => {
        const handleBeforePrint = () => { document.body.style.background = "#fff"; };
        const handleAfterPrint = () => { document.body.style.background = "#f7fafc"; };
        
        window.addEventListener('beforeprint', handleBeforePrint);
        window.addEventListener('afterprint', handleAfterPrint);
        
        return () => {
            window.removeEventListener('beforeprint', handleBeforePrint);
            window.removeEventListener('afterprint', handleAfterPrint);
        };
    }, []);

    // --- 4. RENDER LOGIC ---
    return (
        <div className="d-flex align-items-center justify-content-center" style={{ minHeight: '100vh', background: '#f7fafc' }}>
            <div className="shadow rounded-4 bg-white p-4 mx-auto printable-area" style={{ maxWidth: '480px', minWidth: '320px', border: '1.5px solid #e0e0e0' }}>
                <div className="d-flex flex-column align-items-center mb-2">
                    <Image src="/img/logo1.png" alt="Montaj Logo" width={210} height={70} style={{ height: 'auto' }} className="mx-auto" priority />
                    <div className="text-center mt-3">
                        <p className="mb-0 fw-bold">📖 ব্যঞ্জনবর্ণ বুক ক্যাফে</p>
                        <p className="mb-0" style={{ fontSize: '0.9em' }}>২০/৪, এন সি মুখার্জি লেন</p>
                        <p className="mb-0" style={{ fontSize: '0.9em' }}>কোন্নগর, হুগলী - ৭১২২৩৫</p>
                    </div>
                    <h3 className="fw-bold mt-3 mb-2" style={{ color: '#229651' }}>
                        {/* This will now correctly show "Tax Invoice / Bill" */}
                        {order?.billGenerated ? "Tax Invoice / Bill" : "Order Slip"}
                    </h3>
                    
                    {errorMsg && (
                         <div className="my-2 fs-6 text-danger fw-bold text-center">
                            <span style={{ fontSize: '2.5rem' }}>❌</span>
                            <div className="mt-2">{errorMsg}</div>
                        </div>
                    )}
                </div>
                
                <hr />
                
                <div className="mb-2 text-center">
                    {(loading || authLoading) && (
                        <>
                            <div className="spinner-border text-success" role="status" style={{ width: '3rem', height: '3rem' }}>
                                <span className="visually-hidden">Loading...</span>
                            </div>
                            <p className="mt-2 text-muted">Fetching Bill Details...</p>
                        </>
                    )}
                    
                    {/* This will now render the CORRECTED OrderSlip */}
                    {!loading && !errorMsg && order && ( 
                        <OrderSlip order={order} /> 
                    )}
                </div>

                {/* --- FIX #4: Updated "Back to Orders" link --- */}
                <div className="d-flex justify-content-between mt-4 no-print">
                    <Link 
                        href="/orders" // <-- Changed from admin dashboard to user orders
                        className="btn btn-outline-secondary px-4"
                    >
                        Back to Orders
                    </Link>
                    
                    <button 
                        onClick={() => window.print()} 
                        className="btn btn-primary px-4"
                        disabled={!order || loading}
                    >
                        Print Slip
                    </button>
                </div>
            </div>
        </div>
    );
}