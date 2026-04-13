// app/components/PrintButton.js
"use client";

import html2pdf from 'html2pdf.js';

export default function PrintButton({ billNo, wrapperId }) {

    const handlePrint = async () => {
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        const element = document.getElementById(wrapperId);

        if (!element) {
            alert('Could not find bill element to print.');
            return;
        }

        // --- DESKTOP LOGIC: Improved Iframe Printing ---
        if (!isMobile) {
            // Create a hidden iframe
            const iframe = document.createElement('iframe');
            iframe.style.position = 'fixed';
            iframe.style.right = '0';
            iframe.style.bottom = '0';
            iframe.style.width = '0';
            iframe.style.height = '0';
            iframe.style.border = '0';
            document.body.appendChild(iframe);

            const doc = iframe.contentWindow.document;

            // Inject styles specifically for the 80mm thermal printer
            doc.write(`
                <html>
                    <head>
                        <title>Bill_${billNo}</title>
                        <style>
                            body { 
                                margin: 0; 
                                padding: 0; 
                                font-family: 'Courier New', Courier, monospace; 
                            }
                            #print-container { 
                                width: 80mm; 
                                padding: 5mm;
                            }
                            pre { 
                                white-space: pre-wrap; 
                                word-wrap: break-word; 
                                font-size: 10pt; 
                                margin: 0;
                            }
                            img { 
                                max-width: 150px; 
                                display: block; 
                                margin: 0 auto 10px auto; 
                            }
                            @page { 
                                size: 80mm auto; 
                                margin: 0; 
                            }
                        </style>
                    </head>
                    <body>
                        <div id="print-container">
                            ${element.innerHTML}
                        </div>
                    </body>
                </html>
            `);
            doc.close();

            // Give the browser a moment to render the injected HTML
            iframe.contentWindow.focus();
            setTimeout(() => {
                iframe.contentWindow.print();
                document.body.removeChild(iframe);
            }, 500);
            return;
        }

        // --- MOBILE LOGIC: PDF Generation ---
        try {
            const opt = {
                margin: 5,
                filename: `Bill_${billNo}.pdf`,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 3, useCORS: true }, // Higher scale for clarity
                jsPDF: { unit: 'mm', format: [80, 297], orientation: 'portrait' }
            };

            await html2pdf().from(element).set(opt).save();

        } catch (err) {
            alert('❌ PDF download failed: ' + err.message);
        }
    };

    const handleClose = () => {
        window.close();
    };

    return (
        <div className="flex justify-center items-center gap-4 print:hidden my-4">
            <button
                onClick={handlePrint}
                className="py-2 px-6 bg-green-600 text-white font-semibold rounded-lg shadow-md hover:bg-green-700 transition"
            >
                🖨️ Print / Download
            </button>
            <button
                onClick={handleClose}
                className="py-2 px-6 bg-red-600 text-white font-semibold rounded-lg shadow-md hover:bg-red-700 transition"
            >
                ❌ Close
            </button>
        </div>
    );
}