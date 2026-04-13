// app/components/layout/Footer.js
export default function Footer() {
  return (
    <footer id="main-footer" className="bg-stone-100 border-t border-stone-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
		<div className="grid grid-cols-1 md:grid-cols-3 gap-8">
		  
		  {/* --- Column 1: About Montaj --- */}
		  <div>
			<h3 className="text-lg font-semibold font-serif text-stone-800">Montaj Publishing House</h3>
			<p className="mt-4 text-sm text-stone-600 leading-relaxed">
			  Bengali books, inspiring stories, and a cozy café experience. Discover your next favorite read with us.
			</p>
		  </div>

		  {/* --- Column 2: Contact Details --- */}
		  <div>
			<h3 className="text-lg font-semibold font-serif text-stone-800">যোগাযোগ</h3>
			<div className="mt-4 space-y-3 text-sm text-stone-600">

			  {/* Phone & WhatsApp */}
			  <div className="flex items-center gap-3">
				<i className="fas fa-phone-alt w-4 text-center text-stone-500"></i>
				<a href="https://wa.me/918420080346" target="_blank" rel="noopener noreferrer" className="text-green-500 hover:text-green-700" title="Chat on WhatsApp">
				  <i className="fab fa-whatsapp text-xl"></i>
				</a>
				<a href="tel:+918420080346" className="hover:text-orange-600 font-semibold">
				  +91 8420080346
				</a>
			  </div>

			  {/* Facebook */}
			  <div className="flex items-center gap-3">
				<i className="fab fa-facebook w-4 text-center text-blue-600"></i>
				<a href="https://www.facebook.com/profile.php?id=100071918402206" target="_blank" rel="noopener noreferrer" className="hover:text-orange-600">
				  Find us on Facebook
				</a>
			  </div>

			  {/* Email */}
			  <div className="flex items-center gap-3">
				<i className="fas fa-envelope w-4 text-center text-stone-500"></i>
				<a href="mailto:Montaj.publisher@gmail.com" className="hover:text-orange-600">Montaj.publisher@gmail.com</a>
			  </div>

			</div>
		  </div>

		  {/* --- Column 3: Physical Addresses --- */}
		  <div>
			<h3 className="text-lg font-semibold font-serif text-stone-800">আমাদের ঠিকানা</h3>
			<div className="mt-4 space-y-4">
			  {/* Publisher Address */}
			  <div>
				<h4 className="text-md font-semibold text-stone-700 flex items-center gap-2">
				  <i className="fas fa-book-open text-orange-500"></i>
				  <span>প্রকাশকের ঠিকানা</span>
				</h4>
				<p className="mt-1 text-sm text-stone-600 leading-relaxed">
				  ৫/১ গোয়ালা পাড়া লেন<br/>
				  হিন্দমোটর, হুগলী - ৭১২২৩৩
				</p>
			  </div>
			  {/* Café Address */}
			  <div>
				<h4 className="text-md font-semibold text-stone-700 flex items-center gap-2">
				  <i className="fas fa-mug-hot text-orange-500"></i>
				  <span>ব্যঞ্জনবর্ণ বুক ক্যাফে</span>
				</h4>
				<p className="mt-1 text-sm text-stone-600 leading-relaxed">
				  ২০/৪, এন সি মুখার্জি লেন<br/>
				  কোন্নগর, হুগলী - ৭১২২৩৫
				</p>
			  </div>
			</div>
		  </div>	  
        </div>
        <div className="mt-12 border-t border-stone-300 pt-8 text-center text-sm text-stone-500">
          <p>© {new Date().getFullYear()} মন্তাজ পাবলিশিং হাউজ | All Rights Reserved.</p>
          <p className="mt-1">কারিগরী সহায়তা: RR Software</p>
        </div>
      </div>
    </footer>
  );
}