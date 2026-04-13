// app/privacy-policy/page.js
import Link from 'next/link';
import IconMenu from '../../components/layout/IconMenu';

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-white py-12 sm:py-16">
      <IconMenu />
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="bg-white p-8 sm:p-12 rounded-lg shadow-md">
          
          {/* --- Privacy Policy Section (UPDATED) --- */}
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-stone-900 text-center">Privacy Policy</h1>
          <div className="mt-8 space-y-4 text-stone-700 leading-relaxed">
            
            <p>This Privacy Policy outlines how <strong>Montaj Publishing House</strong> (&quot;Montaj&quot;, &quot;we&quot;, &quot;us&quot;) collects, uses, shares, and protects your personal information when you access our website <a href="https://www.montajpublishinghouse.in" className="text-orange-600 hover:underline">https://www.montajpublishinghouse.in</a>.</p>

            <h2 className="text-2xl font-serif font-semibold text-stone-800 pt-6">1. Information We Collect</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Personal data: name, phone number, email address, shipping address.</li>
              <li>Payment information: UPI or other payment gateway details.</li>
              <li>Browsing data: IP address, browser type, pages visited.</li>
            </ul>

            <h2 className="text-2xl font-serif font-semibold text-stone-800 pt-6">2. How We Use Your Information</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>To process and deliver your book orders.</li>
              <li>To contact you regarding purchases or inquiries.</li>
              <li>To improve user experience and site performance.</li>
              <li>To conduct research, surveys, and customer feedback.</li>
            </ul>

            <h2 className="text-2xl font-serif font-semibold text-stone-800 pt-6">3. Sharing of Information</h2>
            <p>We do not sell your personal data. Information may be shared with delivery partners, payment gateways, or if required by law.</p>

            <h2 className="text-2xl font-serif font-semibold text-stone-800 pt-6">4. Data Security</h2>
            <p>We implement industry-standard measures to safeguard your information. However, we cannot guarantee complete security over the internet.</p>

            <h2 className="text-2xl font-serif font-semibold text-stone-800 pt-6">5. Data Retention</h2>
            <p>Your data is retained for as long as necessary to fulfill the purposes described or as required by law. You can request deletion by contacting us.</p>

            <h2 className="text-2xl font-serif font-semibold text-stone-800 pt-6">6. Your Rights</h2>
            <p>You may access, update, or delete your personal data. For any requests, contact us at <a href="mailto:Montaj.publishers@gmail.com" className="text-orange-600 hover:underline">Montaj.publishers@gmail.com</a>.</p>

            <h2 className="text-2xl font-serif font-semibold text-stone-800 pt-6">7. Consent</h2>
            <p>By using our site, you consent to the collection and use of your data as outlined in this policy.</p>

            <h2 className="text-2xl font-serif font-semibold text-stone-800 pt-6">8. Updates to This Policy</h2>
            <p>This policy may be updated periodically. Please review it regularly for any changes.</p>
          </div>

          {/* --- Refund & Return Policy Section (UPDATED) --- */}
          <h2 className="text-2xl font-serif font-semibold text-stone-800 mt-12 border-t border-stone-200 pt-8">Refund & Return Policy</h2>
          <div className="mt-4 space-y-4 text-stone-700 leading-relaxed">
            <ul className="list-disc pl-6 space-y-2">
              <li>All refund requests must be made within <strong>7 days</strong> of purchase.</li>
              <li>Refunds, if approved, will be credited to the original payment mode within <strong>10 business days</strong>.</li>
              <li>Returns must be requested within <strong>3 days</strong> of delivery. Approved returns will be processed and refunded within <strong>7 days</strong> to the original payment method.</li>
              <li><strong>No exchanges</strong> will be provided. Please place a new order after initiating a return within the 3-day window.</li>
              <li>For refund or return support, email <a href="mailto:Montaj.publishers@gmail.com" className="text-orange-600 hover:underline">Montaj.publishers@gmail.com</a> or call <a href="tel:+918420080346" className="text-orange-600 hover:underline">+91 8420080346</a>.</li>
            </ul>
          </div>

          {/* --- Shipping Policy Section (UPDATED) --- */}
          <h2 className="text-2xl font-serif font-semibold text-stone-800 mt-12 border-t border-stone-200 pt-8">Shipping Policy</h2>
          <div className="mt-4 space-y-4 text-stone-700 leading-relaxed">
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Order Processing Time:</strong> All orders are processed within <strong>3 business days</strong>. Orders placed on weekends or holidays will be processed on the next business day.</li>
              <li><strong>Shipping Time:</strong> Once your order has been processed and shipped, delivery usually takes between <strong>7 to 10 working days</strong>, depending on your location.</li>
              <li><strong>Shipping Methods and Carriers:</strong> We use trusted carriers to deliver your order safely and on time. Shipping methods may vary based on your location and order size.</li>
            </ul>
          </div>

          {/* --- Terms and Conditions Section (UPDATED) --- */}
          <h2 className="text-2xl font-serif font-semibold text-stone-800 mt-12 border-t border-stone-200 pt-8">Terms and Conditions</h2>
          <div className="mt-4 space-y-4 text-stone-700 leading-relaxed">
            <ul className="list-disc pl-6 space-y-2">
              <li>Users must provide accurate information while placing orders.</li>
              <li>Misuse or fraud may lead to cancellation of orders and legal action.</li>
              <li>Montaj is not liable for third-party payment failures or delivery delays caused by courier services.</li>
              <li>All disputes shall be subject to jurisdiction in Hooghly, West Bengal.</li>
            </ul>
          </div>

          {/* --- Back to Home Link (Cleaned up) --- */}
          <div className="text-center mt-12">
            <Link href="/" className="font-semibold text-orange-600 hover:text-orange-800 transition-colors">
              &larr; হোমপেজে ফিরে যান
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}