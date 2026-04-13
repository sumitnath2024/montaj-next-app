// app/about-us/page.js
import Link from 'next/link';
import IconMenu from '../../components/layout/IconMenu';
import Navbar from '../../components/layout/Navbar';
export default function AboutUsPage() {
  return (
    <div className="bg-white py-12 sm:py-16">	
	<IconMenu />
	
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="bg-white p-8 sm:p-12 rounded-lg shadow-md">
          <h1 className="text-4xl font-serif font-bold text-center text-stone-900 mb-6">আমাদের সম্পর্কে</h1>
          <div className="space-y-4 text-stone-700 text-justify leading-relaxed">
            <p>মন্তাজ, শিশু কিশোরদের জন্য বাংলা বইয়ের নতুন জগৎ। ছড়ার ছন্দে হোক বা সরেস গল্পে, মন্তাজের প্রতিটি উপস্থাপনায় আমরা নতুন কিছু করতে চাই।</p>
            <p>বাংলা সাহিত্যের অতি পরিচিত মুখ হোক বা নতুন লেখনী ― মন্তাজের সৃজনে মেলবন্ধন হবে সুসাহিত্যের সঙ্গে সুপাঠকের। মন্তাজ-এর বইয়ের প্রতিটি পৃষ্ঠা পাঠকের চেতনাকে ছুঁয়ে যায় এবং নতুন ভাবনার দ্বার খুলে দেয়।</p>
            <p>কেবলমাত্র বই বিক্রয় নয়, মন্তাজ একাধারে একটি সাহিত্যের আন্দোলন, যার লক্ষ্য শিশুদের পড়াশোনার প্রতি আগ্রহ জাগানো এবং সাংস্কৃতিক চেতনার বিকাশ।</p>
            <p>মন্তাজ পাবলিশিং হাউজের একমাত্র নিজস্ব বিপণী হল ব্যঞ্জনবর্ণ। এখানে বাংলা প্রকাশনা জগতের সব ধরণের বই অনলাইনে এবং ক্যাফে থেকে কিনতে পারবেন।</p>
          </div>

          {/* --- Back to Home Link --- */}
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