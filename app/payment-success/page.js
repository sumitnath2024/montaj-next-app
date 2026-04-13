'use client';

import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { db, auth } from '../../firebase/config';
import IconMenu from '../components/layout/IconMenu';
import { 
    doc, getDoc, addDoc, collection, updateDoc, setDoc, serverTimestamp 
} from 'firebase/firestore'; 
import { onAuthStateChanged } from 'firebase/auth';
import { sendEmail } from '../components/lib/email'; 
import { useCart } from '../context/CartContext'; 
import * as htmlToImage from 'html-to-image';
import { jsPDF } from 'jspdf';

// --- UTILITY FUNCTIONS ---
function generateOrderNumber(orderDocId) {
    const now = new Date();
    const y = String(now.getFullYear()).slice(-2);
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const suffix = orderDocId.slice(-6).toUpperCase();
    return `MO${d}${m}${y}${suffix}`;
}

// --- FINALIZATION LOGIC FOR PHYSICAL BOOKS ---
async function finalizeOrderAfterPayment(txnId, userEmail) { 
    let emailSent = false;

    try {
        const pendingOrderJSON = localStorage.getItem(`pending_order_${txnId}`);
        if (!pendingOrderJSON) {
            throw new Error("Could not find pending order details. The session may have expired.");
        }

        const pendingOrder = JSON.parse(pendingOrderJSON);
        const { deliveryDetails, deliveryMode, specialNote, cartItems, userId } = pendingOrder;

        const subtotal = cartItems.reduce((sum, item) => sum + (item.quantityInCart * (item.sellPrice * (1 - item.appliedDiscount / 100))), 0);
        const totalWithoutDiscount = cartItems.reduce((sum, item) => sum + (item.quantityInCart * item.sellPrice), 0);
        
        let deliveryCharge = 0;
        if (deliveryMode === 'shipping' && deliveryDetails.state) {
            const isWestBengal = deliveryDetails.state.toLowerCase() === "west bengal";
            if (totalWithoutDiscount < 100) deliveryCharge = 0;
            else if (isWestBengal) deliveryCharge = totalWithoutDiscount >= 800 ? 0 : 60;
            else {
                if (totalWithoutDiscount < 800) deliveryCharge = 120;
                else if (totalWithoutDiscount < 1500) deliveryCharge = 60;
                else deliveryCharge = 0;
            }
        }
        const grandTotal = subtotal + deliveryCharge;

        let orderSummaryStatus = "Order Placed ( Paid Online)"; 
        if (deliveryMode === 'shipping') {
            orderSummaryStatus = "Shipping Order ( Paid Online)";
        } else if (deliveryMode === 'pickup') {
            orderSummaryStatus = "Self Pick Up ( Paid Online )";
        }

        const finalOrderItems = cartItems.map(item => ({
            bookId: item.id,
            name: item.name,
            orderplacedquantity: item.quantityInCart,
            price: item.sellPrice,
            discount: item.appliedDiscount,
            cgst: item.cgst || 0,
            igst: item.igst || 0,
            finalPrice: item.quantityInCart * (item.sellPrice * (1 - item.appliedDiscount / 100)),
        }));

        const orderData = {
            receiver: deliveryDetails,
            deliveryMode,
            note: specialNote,
            items: finalOrderItems,
            userId: userId, 
            paymentMethod: 'Online',
            paymentStatus: 'Success',
            orderStatus: 'Confirmed',
            orderSummaryStatus: orderSummaryStatus, 
            createdAt: new Date(),
            deliveryCharge,
            totalPaid: grandTotal,
            transactionId: txnId, 
        };

        const orderDocRef = await addDoc(collection(db, 'orders'), orderData);
        const orderNumber = generateOrderNumber(orderDocRef.id);
        await updateDoc(orderDocRef, {
            orderNumber: orderNumber,
            orderId: orderDocRef.id
        });

        localStorage.setItem(`completed_order_${txnId}`, orderDocRef.id);

        if (userEmail) {
            try {
                const itemsHtml = `
                    <table border="1" cellpadding="10" cellspacing="0" style="width:100%; border-collapse: collapse; margin-top: 20px;">
                        <thead style="background-color: #f4f4f4;">
                            <tr>
                                <th style="text-align: left;">Item</th>
                                <th style="text-align: center;">Quantity</th>
                                <th style="text-align: right;">Price</th>
                                <th style="text-align: right;">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${finalOrderItems.map(item => `
                                <tr>
                                    <td>${item.name}</td>
                                    <td style="text-align: center;">${item.orderplacedquantity}</td>
                                    <td style="text-align: right;">₹${item.price.toFixed(2)}</td>
                                    <td style="text-align: right;">₹${item.finalPrice.toFixed(2)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                `;

                const subject = `Your Order Confirmation - ID: ${orderNumber}`;
                const message = `
                    <div style="font-family: Arial, sans-serif; line-height: 1.6;">
                        <h1>Thank you for your order!</h1>
                        <p>Hi ${deliveryDetails.name},</p>
                        <p>We've received your order (ID: <strong>${orderNumber}</strong>) and will begin processing it shortly.</p>
                        ${itemsHtml}
                    </div>
                `;
    
                await sendEmail(userEmail, subject, message);
                emailSent = true;
            } catch (emailError) {
                console.error("Email failed:", emailError);
            }
        }

        localStorage.removeItem(`pending_order_${txnId}`);
		localStorage.removeItem('cartItems'); 
        
        return { orderId: orderDocRef.id, emailSentStatus: emailSent };

    } catch (error) {
        console.error("Error finalizing physical order:", error);
        return { orderId: null, emailSentStatus: false };
    }
}

// --- FINALIZATION LOGIC FOR E-BOOKS ---
async function finalizeEbookPurchase(userId, transactionId) {
    try {
        if (!userId) throw new Error("You must be logged in to purchase e-books.");

        const purchaseDetailsJSON = localStorage.getItem('pendingPurchaseDetails');
        if (!purchaseDetailsJSON) {
            throw new Error("Could not find e-book purchase details.");
        }
        
        const purchaseDetails = JSON.parse(purchaseDetailsJSON);
        const book = purchaseDetails.bookDetails;

        const libraryRef = doc(db, 'users', userId, 'e-library', purchaseDetails.bookId);

        await setDoc(libraryRef, {
            name: book.name,
            author: book.author,
            coverUrl: book.coverUrl,
            epubUrl: book.epubUrl, 
            addedDate: serverTimestamp()
        });
        
        localStorage.setItem(`completed_ebook_${transactionId}`, 'true');

        localStorage.removeItem('pendingTxnId');
        localStorage.removeItem('purchaseType');
        localStorage.removeItem('pendingPurchaseDetails');
		localStorage.removeItem('cartItems'); 
        
        return { success: true };

    } catch (error) {
        console.error("Error finalizing e-book purchase:", error);
        return { success: false };
    }
}

// --- Order Slip Sub-Component ---
function OrderSlip({ order }) {
    if (!order) return null;

    let dateStr = "—";
    if (order.createdAt) {
        const d = order.createdAt.toDate ? order.createdAt.toDate() : new Date();
        dateStr = d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
    }

    const subtotal = (order.items || []).reduce((sum, item) => sum + (item.finalPrice || 0), 0);
    const deliveryCharge = order.deliveryCharge || 0;
    const grandTotal = subtotal + Number(deliveryCharge);

    return (
        <div className="text-start">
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
            
            <table className="table table-bordered align-middle mb-2" style={{ fontSize: '0.9em' }}>
                <thead className="table-light">
                    <tr>
                        <th className="text-center" style={{width: '25px'}}>#</th>
                        <th className="text-start">Product</th>
                        <th className="text-center">Qty</th>
                        <th className="text-center">Price</th>
                        <th className="text-center">Disc%</th>
                        <th className="text-center">Total</th>
                    </tr>
                </thead>
                <tbody>
                    {(order.items || []).map((item, i) => (
                        <tr key={item.bookId || i}>
                            <td className="text-center">{i + 1}</td>
                            <td className="text-start">{item.name}</td>
                            <td className="text-center">{item.orderplacedquantity}</td>
                            <td className="text-center">₹{item.price.toFixed(2)}</td>
                            <td className="text-center">{item.discount || 0}%</td>
                            <td className="text-center">₹{item.finalPrice.toFixed(2)}</td> 
                        </tr>
                    ))}
                </tbody>
            </table>

            <table className="table" style={{ fontSize: '1em' }}>
                <tbody>
                    <tr><td className="text-end border-0" colSpan="5"><strong>Subtotal:</strong></td><td className="text-end border-0" style={{ width: '80px' }}>₹{subtotal.toFixed(2)}</td></tr>
                    <tr><td className="text-end border-0" colSpan="5"><strong>Delivery Charge:</strong></td><td className="text-end border-0">₹{Number(deliveryCharge).toFixed(2)}</td></tr>
                    <tr><td className="text-end border-0" colSpan="5"><strong>Grand Total:</strong></td><td className="text-end border-0"><strong>₹{grandTotal.toFixed(2)}</strong></td></tr>
                </tbody>
            </table>
        </div>
    );
}

// --- Main Page Component ---
export default function PaymentSuccessPage() {
    const searchParams = useSearchParams();
    const [status, setStatus] = useState('idle'); 
    const [order, setOrder] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');
    const [successMsg, setSuccessMsg] = useState('Verifying user... Please Wait.');
    const [emailStatusMsg, setEmailStatusMsg] = useState('');
    const [purchaseType, setPurchaseType] = useState(null); 
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);
    const { clearCart } = useCart();

    // ✨ NEW: States for PDF Download
    const slipRef = useRef(null);
    const [isDownloading, setIsDownloading] = useState(false);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            setAuthLoading(false);
        });
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        if (status !== 'idle' || authLoading) return;

        const processPayment = async () => {
            setStatus('verifying'); 
            setSuccessMsg('Verifying Payment... Please Wait.');
            
            const txnId = searchParams.get('txnId');

            if (!txnId) {
                setErrorMsg("Invalid URL. Transaction ID is missing.");
                setStatus('error');
                return;
            }

            try {
                const completedOrderId = localStorage.getItem(`completed_order_${txnId}`);
                if (completedOrderId) {
                    const orderDoc = await getDoc(doc(db, "orders", completedOrderId));
                    if (orderDoc.exists()) {
                        setOrder({ id: orderDoc.id, ...orderDoc.data() });
                        setSuccessMsg("Your order has already been confirmed.");
                        if(user?.email) setEmailStatusMsg("📧 A confirmation mail was already sent.");
                        setStatus('success');
                        clearCart();
                        return; 
                    }
                }

                const completedEbook = localStorage.getItem(`completed_ebook_${txnId}`);
                if (completedEbook) {
                    setPurchaseType('ebook');
                    setSuccessMsg("Payment Successful! Your e-book has been added to 'My Library'.");
                    setStatus('success');
                    clearCart();
                    return;
                }

                const isLocal = window.location.hostname === "localhost";
                const baseUrl = isLocal 
                    ? "http://localhost:5001/montaj-89fe5/us-central1/api" 
                    : "https://us-central1-montaj-89fe5.cloudfunctions.net/api";
                
                const fetchUrl = `${baseUrl}/check-payment-status/${txnId}`;
                const res = await fetch(fetchUrl);
                const data = await res.json();

                if (data && (data.state === "COMPLETED" || data.code === "PAYMENT_SUCCESS")) {
                    const pType = localStorage.getItem('purchaseType');
                    setPurchaseType(pType);

                    if (pType === 'ebook') {
                        if(!user) throw new Error("You must be logged in to purchase e-books.");
                        const { success } = await finalizeEbookPurchase(user.uid, txnId);
                        if (success) {
                            setSuccessMsg("Payment Successful! Your e-book has been added to 'My Library'.");
                            setStatus('success');
                            clearCart(); 
                        } else {
                            throw new Error("Failed to add e-book to your library.");
                        }
                    } else {
                        const { orderId, emailSentStatus } = await finalizeOrderAfterPayment(txnId, user?.email); 
                        if (orderId) {
                            const orderDoc = await getDoc(doc(db, "orders", orderId));
                            if (orderDoc.exists()) {
                                setOrder({ id: orderDoc.id, ...orderDoc.data() });
                                setSuccessMsg("Payment successful and order placed!");
                                
                                if (user?.email) {
                                    if (emailSentStatus) setEmailStatusMsg("📧 A confirmation mail has been sent.");
                                    else setEmailStatusMsg("⚠️ Your order is confirmed, but we had trouble sending the confirmation email.");
                                } else {
                                    setEmailStatusMsg("Please save or download your receipt below for tracking.");
                                }
                                
                                setStatus('success');
                                clearCart();
                            } else {
                                throw new Error("Order not found in database after finalization.");
                            }
                        } else {
                            throw new Error("Failed to finalize the order.");
                        }
                    }
                } else {
                    throw new Error("Payment failed, was cancelled, or could not be verified.");
                }
            } catch (err) {
                console.error("Payment processing error:", err);
                setErrorMsg(err.message || "Could not process your purchase. Please contact support.");
                setStatus('error');
            }
        };

        if (searchParams && !authLoading) {
            processPayment();
        }

    }, [searchParams, user, authLoading, clearCart, status]); 

    // ✨ NEW: PDF Generation Function
    const downloadPDF = async () => {
        if (!slipRef.current) return;
        setIsDownloading(true);

        try {
            // Hide elements with 'no-print' class temporarily
            const noPrintElements = slipRef.current.querySelectorAll('.no-print');
            noPrintElements.forEach(el => el.style.display = 'none');

            // Generate image with fonts skipped to bypass CORS
            const dataUrl = await htmlToImage.toPng(slipRef.current, { 
                pixelRatio: 2, 
                backgroundColor: '#ffffff',
                skipFonts: true, 
                fontEmbedCSS: '',
            });

            // Restore hidden elements
            noPrintElements.forEach(el => el.style.display = '');

            const img = new Image();
            img.src = dataUrl;
            
            await new Promise((resolve) => {
                img.onload = resolve;
            });

            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (img.height * pdfWidth) / img.width;
            
            pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`Receipt_${order?.orderNumber || searchParams.get('txnId') || 'Order'}.pdf`);
            
        } catch (error) {
            console.error("Error generating PDF:", error);
            alert("Failed to download receipt. Please try again.");
            
            const noPrintElements = slipRef.current.querySelectorAll('.no-print');
            noPrintElements.forEach(el => el.style.display = '');
        } finally {
            setIsDownloading(false);
        }
    };

    return (
        <div className="d-flex align-items-center justify-content-center" style={{ minHeight: '100vh', background: '#f7fafc' }}>
            <IconMenu className="no-print" />
            {/* ✨ Attached slipRef to the container we want to capture */}
            <div ref={slipRef} className="shadow rounded-4 bg-white p-4 mx-auto" style={{ maxWidth: '480px', minWidth: '320px', border: '1.5px solid #e0e0e0' }}>
                <div className="d-flex flex-column align-items-center mb-2">
                    <Image src="/img/logo1.png" alt="Montaj Logo" width={210} height={70} style={{ height: 'auto' }} className="mx-auto" priority />
                    <div className="text-center mt-3">
                        <p className="mb-0 fw-bold">📖 ব্যঞ্জনবর্ণ বুক ক্যাফে</p>
                        <p className="mb-0" style={{ fontSize: '0.9em' }}>২০/৪, এন সি মুখার্জি লেন</p>
                        <p className="mb-0" style={{ fontSize: '0.9em' }}>কোন্নগর, হুগলী - ৭১২২৩৫</p>
                    </div>
                    <h3 className="fw-bold mt-3 mb-2" style={{ color: '#229651' }}>Payment Receipt</h3>
                    
                    {status === 'success' && successMsg && (
                        <div className="mb-2 fs-6 text-primary fw-bold text-center">
                            <span style={{ fontSize: '2.5rem' }}>✅</span>
                            <div className="mt-2">{successMsg}</div>
                        </div>
                    )}
                    {status === 'error' && errorMsg && (
                         <div className="mb-2 fs-6 text-danger fw-bold text-center">
                            <span style={{ fontSize: '2.5rem' }}>❌</span>
                            <div className="mt-2">{errorMsg}</div>
                        </div>
                    )}
                </div>
                
                <hr />
                
                <div className="mb-2 text-center">
                    {(authLoading || status === 'verifying') && (
                        <>
                            <div className="spinner-border text-success" role="status" style={{ width: '3rem', height: '3rem' }}>
                                <span className="visually-hidden">Loading...</span>
                            </div>
                            <p className="mt-2 text-muted">{successMsg}</p>
                        </>
                    )}
                    
                    {status === 'success' && purchaseType !== 'ebook' && order && ( 
                        <OrderSlip order={order} /> 
                    )}

                    {status === 'success' && purchaseType === 'ebook' && (
                        <div className="alert alert-success">
                            Your new e-book has been added to <strong>My Library</strong>. Happy reading!
                        </div>
                    )}
                </div>

                {emailStatusMsg && purchaseType !== 'ebook' && (
                    <div className={`mt-3 alert ${emailStatusMsg.startsWith('📧') ? 'alert-success' : 'alert-warning'} p-2 small no-print`}>
                        {emailStatusMsg}
                    </div>
                )}

                <div className="d-flex justify-content-between mt-4 no-print">
                    {purchaseType !== 'ebook' && (
                        // ✨ Upgraded button to trigger PDF generation
                        <button 
                            onClick={downloadPDF} 
                            disabled={!order || isDownloading || status !== 'success'}
                            className="btn btn-outline-primary px-4 d-flex align-items-center"
                        >
                            {isDownloading ? (
                                <><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Generating...</>
                            ) : (
                                'Download Receipt'
                            )}
                        </button>
                    )}
                    
                    {status !== 'verifying' && status !== 'idle' && (
                        <Link 
                            href={purchaseType === 'ebook' ? '/my-library' : '/'} 
                            className="btn btn-success px-4"
                            style={purchaseType === 'ebook' ? { width: '100%' } : {}}
                        >
                           {purchaseType === 'ebook' ? 'Go to My Library' : 'Go to Home'}
                        </Link> 
                    )}
                </div>
            </div>
        </div>
    );
}