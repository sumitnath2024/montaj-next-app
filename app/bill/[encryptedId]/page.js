import { notFound } from 'next/navigation';
import { db } from '../../../firebase/config';
import { collection, doc, getDoc, query, where, limit, getDocs } from "firebase/firestore";
import CryptoJS from 'crypto-js';
import Image from 'next/image';
import PrintButton from '../../components/PrintButton';

/**
 * Fetches item details using the exact collection name saved during bill generation.
 */
async function getItemName(collectionName, itemId) {
    if (!itemId || !collectionName) return "Unknown Item";
    
    try {
        const itemRef = doc(db, collectionName, itemId);
        const itemSnap = await getDoc(itemRef);
        
        if (itemSnap.exists()) {
            const data = itemSnap.data();
            // If it's a book, show "Name - Author"
            if (data.ename) {
                return `${data.ename} - ${data.eauthor || 'Unknown Author'}`;
            }
            return data.name || "Unnamed Item";
        }
        return "Item Not Found";
    } catch (e) { 
        console.error("Firestore Fetch Error:", e);
        return "Error Loading Name"; 
    }
}

/**
 * Reverses the double-encoding (btoa + CryptoJS) used in the generator.
 */
async function getBillData(encryptedId) {
    const secretKey = "montajSecret";
    let billNo = "";

    try {
        // Step 1: Undo URL-safe character replacements
        let base64Layer2 = decodeURIComponent(encryptedId)
            .replace(/-/g, '+')
            .replace(/_/g, '/');

        // Step 2: Restore Base64 padding
        while (base64Layer2.length % 4 !== 0) {
            base64Layer2 += '=';
        }

        // Step 3: Undo the btoa() encoding using Node.js Buffer
        const cryptoJSStandardBase64 = Buffer.from(base64Layer2, 'base64').toString('utf-8');

        // Step 4: Decrypt the standard CryptoJS string
        const bytes = CryptoJS.AES.decrypt(cryptoJSStandardBase64, secretKey);
        billNo = bytes.toString(CryptoJS.enc.Utf8);

        if (!billNo) throw new Error("Decryption resulted in empty string");
    } catch (err) {
        console.error("Decryption Error:", err.message);
        return null;
    }

    // Step 5: Fetch Bill from Firestore
    const billsRef = collection(db, 'bills');
    const q = query(billsRef, where('billNo', '==', billNo), limit(1));
    const billSnap = await getDocs(q);

    if (billSnap.empty) return null;

    const bill = billSnap.docs[0].data();

    // Step 6: Map item lines to get actual names from inventory
    if (bill.lines && Array.isArray(bill.lines)) {
        bill.lines = await Promise.all(bill.lines.map(async (line) => {
            // Use line.coll which contains 'book_inventory', etc.
            if (!line.isManual && line.coll && line.id) {
                const actualName = await getItemName(line.coll, line.id);
                return { ...line, name: actualName };
            }
            return { ...line, name: line.text || "Manual Entry" };
        }));
    }

    return bill;
}

export default async function BillPage({ params }) {
    const { encryptedId } = await params;
    const bill = await getBillData(encryptedId);

    if (!bill) notFound();

    // FIXED: Thermal Receipt Formatting (No 20-character limit)
    const itemsText = bill.lines?.map((ln, i) => {
        // We use the full ln.name without .substring(0, 20)
        let itemLines = [
            `${(i + 1).toString().padEnd(2)} ${ln.name || ''}`, // Full Name here
            `   ${ln.quantity} ${ln.uom || 'pcs'} x ₹${(ln.sellPrice || 0).toFixed(2)}`
        ];
        
        if (ln.discount) itemLines.push(`   Disc: ${ln.discount}%`);
        if (bill.extraDiscount) itemLines.push(`   Ex Disc: ${bill.extraDiscount}%`);
        
        itemLines.push(`   Line Total: ₹${(ln.lineTotal || 0).toFixed(2)}`);
        itemLines.push("-".repeat(37));
        
        return itemLines.join('\n');
    }).join('\n') || 'No items.';

    const billText = `
📚 ব্যঞ্জনবর্ণ বুক ক্যাফে
২০/৪, এন সি মুখার্জি লেন
কোন্নগর, হুগলী - ৭১২২৩৫
মোঃ- +91 8420080346
-----------------------------------------------------------
Bill No : ${bill.billNo}
Date    : ${bill.date}
-----------------------------------------------------------
Customer Details:
Name    : ${bill.customer?.name || 'N/A'}
Address : ${bill.customer?.address || 'N/A'}
Phone   : ${bill.customer?.phone || '-'}
-----------------------------------------------------------
${itemsText}
Grand Total : ₹${bill.grandTotal?.toFixed(2) || '0.00'}
-----------------------------------------------------------
ধন্যবাদ। আপনার ভবিষ্যতের যেকোনো জিজ্ঞাসা বা পরিষেবার প্রয়োজনে এই বিলটি সংরক্ষণ করুন।
    `;

    return (
        <div className="bg-gray-100 min-h-screen py-5">
            <div id="bill-wrapper" className="w-[80mm] bg-white p-[5mm] mx-auto shadow-lg flex flex-col items-center">
                <Image src="/img/edited-photo.png" alt="Logo" width={150} height={60} className="object-contain" priority />
                <pre className="whitespace-pre-wrap font-mono text-[10pt] mt-3 w-full">
                    {billText}
                </pre>
            </div>
            <PrintButton billNo={bill.billNo} wrapperId="bill-wrapper" />
        </div>
    );
}