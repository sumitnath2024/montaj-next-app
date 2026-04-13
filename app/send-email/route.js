import { NextResponse } from 'next/server';
// You'll need an email provider, e.g., Resend, SendGrid, Nodemailer
// npm install resend
// import { Resend } from 'resend';

// const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request) {
  try {
    const { to, order } = await request.json();

    // --- Simple Email Content ---
    const subject = `Order Confirmation - #${order.orderNumber}`;
    const itemsList = order.items.map(item => 
        `<li>${item.name} (Qty: ${item.orderplacedquantity}) - Rs. ${item.finalPrice.toFixed(2)}</li>`
    ).join('');

    const emailHtml = `
      <div>
        <h1>Thank you for your order, ${order.receiver.name}!</h1>
        <p>Your order <strong>#${order.orderNumber}</strong> has been confirmed.</p>
        <p><strong>Status:</strong> ${order.orderStatus}</p>
        <h3>Order Summary:</h3>
        <ul>${itemsList}</ul>
        <p><strong>Delivery Charge:</strong> Rs. ${order.deliveryCharge.toFixed(2)}</p>
        <p><strong>Total Paid:</strong> Rs. ${order.totalPaid.toFixed(2)}</p>
        <p>Thank you for shopping with Montaj E-commerce!</p>
      </div>
    `;

    // --- !! REPLACE WITH YOUR REAL EMAIL LOGIC !! ---
    // Example using Resend:
    // await resend.emails.send({
    //   from: 'Montaj E-commerce <noreply@yourdomain.com>',
    //   to: [to],
    //   subject: subject,
    //   html: emailHtml,
    // });
    
    // --- SIMULATION ---
    // We are simulating a successful email send
    console.log(`--- SIMULATING EMAIL SEND ---`);
    console.log(`TO: ${to}`);
    console.log(`SUBJECT: ${subject}`);
    console.log(`-----------------------------`);
    // --- END SIMULATION ---

    return NextResponse.json({ success: true, message: 'Email sent' });

  } catch (error) {
    console.error("Error in /api/send-email:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}