// app/components/BlogFeaturedSlideshow.js
"use client";

import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination, Navigation } from 'swiper/modules';
import Link from 'next/link';
import Image from 'next/image';

// Import Swiper styles
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

function FeaturedBlogCard({ post }) {
  return (
    <Link href={`/blogs/${post.id}`} className="group block w-full h-full relative rounded-xl overflow-hidden shadow-lg">
      <Image
        src={post.featuredImageUrl || 'https://placehold.co/600x400?text=Blog'}
        alt={post.title}
        fill
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        className="object-contain transition-transform duration-500 ease-in-out group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
      
      <div className="absolute bottom-0 left-0 p-6">
        <h3 className="text-2xl font-bold text-white mb-2 line-clamp-2">
          {post.title}
        </h3>
        <p className="text-sm font-medium text-orange-300">
          {post.authorName || 'Staff Writer'}
        </p>
      </div>
    </Link>
  );
}

export default function BlogFeaturedSlideshow({ posts }) {
  if (!posts || posts.length === 0) {
    return null;
  }

  return (
    <div className="my-12">

      <Swiper
        modules={[Autoplay, Pagination, Navigation]}
        spaceBetween={30}
        slidesPerView={1}
        loop={true}
        autoplay={{
          delay: 4000,
          disableOnInteraction: false,
        }}
        pagination={{
          clickable: true,
          dynamicBullets: true,
        }}
        navigation={true}
        className="w-full h-[400px] rounded-xl"
        breakpoints={{
          // when window width is >= 640px
          640: {
            slidesPerView: 2,
            spaceBetween: 20,
          },
          // when window width is >= 1024px
          1024: {
            slidesPerView: 3,
            spaceBetween: 30,
          },
        }}
      >
        {posts.map((post) => (
          <SwiperSlide key={post.id}>
            <FeaturedBlogCard post={post} />
          </SwiperSlide>
        ))}
        {/* --- FIX WAS HERE --- */}
      </Swiper>
    </div>
  );
}