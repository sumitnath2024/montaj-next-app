// app/blogs/[id]/page.js
import { notFound } from 'next/navigation';
import { db } from '../../../firebase/config';
import IconMenu from '../../components/layout/IconMenu';
import SocialShareButtonsBlog from '../../components/ShareButtonsBlogs';
import Image from 'next/image';

// Custom Components
import BlogActionButtons from '../../components/BlogActionButtons'; 
import BackButton from '../../components/BackButton'; 
import BlogReviews from '../../components/BlogReviews';
import BlogNavigationArrows from '../../components/BlogNavigationArrows'; 
import TextProtector from '../../components/TextProtector';

// --- HELPER FUNCTIONS ---
const labels = {
  bn: { author: 'লেখক:', category: 'বিভাগ:', description: 'সংক্ষেপে', authorBio: 'লেখক পরিচিতি:', reviews: 'পাঠক প্রতিক্রিয়া:', back: 'পূর্বের পেজে ফিরে যান' },
  en: { author: 'Author:', category: 'Category:', description: 'Excerpt:', authorBio: 'About the Author:', reviews: 'Reviews:', back: 'Return to Previous Page' }
};

function detectLanguage(text = '') {
  const bengaliRegex = /[\u0980-\u09FF]/;
  return bengaliRegex.test(text) ? 'bn' : 'en';
}

// Get Neighboring Blog Post IDs for Navigation
async function getNeighboringBlogIds(postId, currentPostTimestamp) {
    const postsRef = db.collection('blog_posts');
    let prevId = null;
    let nextId = null;

    const prevQuery = postsRef
        .where('createdAt', '<', currentPostTimestamp)
        .orderBy('createdAt', 'desc')
        .limit(1);

    const nextQuery = postsRef
        .where('createdAt', '>', currentPostTimestamp)
        .orderBy('createdAt', 'asc') 
        .limit(1);
    
    const [prevSnapshot, nextSnapshot] = await Promise.all([
        prevQuery.get(),
        nextQuery.get()
    ]);

    if (!prevSnapshot.empty) {
        prevId = prevSnapshot.docs[0].id;
    }

    if (!nextSnapshot.empty) {
        nextId = nextSnapshot.docs[0].id;
    }

    return { prevId, nextId };
}

// --- SEO METADATA ---
export async function generateMetadata({ params }) {
    const { id } = await params;
    const postDoc = await db.collection('blog_posts').doc(id).get();
    
    if (!postDoc.exists) {
        return { title: 'Blog Post Not Found' };
    }
    
    const post = postDoc.data();
    const pageUrl = `https://www.montajpublishinghouse.in/blogs/${id}`;
    const description = post.excerpt ? post.excerpt.substring(0, 160) : `Read "${post.title}" by ${post.authorName} on Montaj.`;

    return {
        title: `${post.title} by ${post.authorName} | Montaj Publishing`,
        description: description,
        openGraph: {
            title: post.title,
            description: description,
            url: pageUrl,
            images: [ { url: post.featuredImageUrl || 'https://www.montajpublishinghouse.in/img/logo.png', width: 800, height: 600, } ],
            type: 'article', 
        },
        twitter: {
            card: 'summary_large_image',
            title: post.title,
            description: description,
            images: [post.featuredImageUrl || 'https://www.montajpublishinghouse.in/img/logo.png'],
        },
    };
}

// --- DATA FETCHING ---
async function getPostData(id) {
    const postDoc = await db.collection('blog_posts').doc(id).get();
    if (!postDoc.exists) notFound();
    
    const postData = { id: postDoc.id, ...postDoc.data() };
    
    let createdAtDate;
    for (const key in postData) {
        if (postData[key] && typeof postData[key].toDate === 'function') {
            if (key === 'createdAt') {
                 createdAtDate = postData[key].toDate(); 
            }
            postData[key] = postData[key].toDate().toISOString();
        }
    }
    
    if (postData.category) {
        try {
            const catDoc = await db.collection("categories").where("name", "==", "Blog").limit(1).get();
            if (!catDoc.empty) {
                const blogCatId = catDoc.docs[0].id;
                const subcategoryDoc = await db.collection("categories").doc(blogCatId).collection("subcategories").doc(postData.category).get();
                if (subcategoryDoc.exists) {
                    postData.categoryName = subcategoryDoc.data().name;
                }
            }
        } catch (error) { 
            console.error("Could not fetch subcategory:", error); 
        }
    }
    
    return { postData, createdAtDate }; 
}

// --- MOBILE METADATA COMPONENT ---
function BlogMetadata({ post, L }) {
    return (
        <TextProtector className="md:hidden">
            <h1 className="font-serif text-4xl font-bold text-stone-900">{post.title}</h1>
            {post.authorName && <p className="mt-2 text-xl text-stone-600"><strong>{L.author}</strong> {post.authorName}</p>}
            {post.categoryName && <p className="mt-1 text-lg text-stone-600"><strong>{L.category}</strong> {post.categoryName}</p>}
        </TextProtector>
    );
}

// --- MAIN PAGE COMPONENT ---
export default async function BlogDetailPage({ params }) {
    const { id } = await params;
    const { postData: post, createdAtDate } = await getPostData(id);
    
    const neighboringIds = await getNeighboringBlogIds(post.id, createdAtDate);
    
    const lang = detectLanguage(post.title);
    const L = labels[lang];

    return (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
            <IconMenu />
            
            {/* Top Navigation Arrows */}
            <BlogNavigationArrows 
                prevId={neighboringIds.prevId} 
                nextId={neighboringIds.nextId} 
                lang={lang} 
            />
            
            {/* Mobile Title View */}
            <BlogMetadata post={post} L={L} /> 

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 mt-4 md:mt-0">
                
                {/* Left Column: Featured Image */}
                <div>
                    {post.featuredImageUrl && (
                        <Image
                            src={post.featuredImageUrl}
                            alt={post.title}
                            width={500}
                            height={700}
                            className="w-full h-auto rounded-lg shadow-lg object-contain bg-gray-100"
                            priority
                        />
                    )}
                </div>

                {/* Right Column: Content (Protected from copying) */}
                <TextProtector className="col-span-2">
                    
                    {/* Desktop Title View */}
                    <div className="hidden md:block">
                        <h1 className="font-serif text-4xl font-bold text-stone-900">{post.title}</h1>
                        {post.authorName && <p className="mt-2 text-xl text-stone-600"><strong>{L.author}</strong> {post.authorName}</p>}
                        {post.categoryName && <p className="mt-1 text-lg text-stone-600"><strong>{L.category}</strong> {post.categoryName}</p>}
                    </div>
                    
                    {/* Blog Excerpt / Main Content */}
                    {post.excerpt && (
                        <div className="mt-8">
                            <h2 className="font-serif text-2xl font-semibold text-stone-800 border-b pb-2">{L.description}</h2>
                            <p className="mt-4 text-stone-700 leading-relaxed whitespace-pre-wrap">{post.excerpt}</p>
                        </div>
                    )}
                    
                    {/* Author Bio */}
                    {post.authorBio && (
                        <div className="mt-8">
                            <h2 className="font-serif text-2xl font-semibold text-stone-800 border-b pb-2">{L.authorBio}</h2>
                            <p className="mt-4 text-stone-700 leading-relaxed whitespace-pre-wrap">{post.authorBio}</p>
                        </div>
                    )}

                    {/* Action Buttons (Like/Save/etc.) */}
                    <div className="mt-8">
                        <BlogActionButtons post={post} />
                    </div>
                </TextProtector>
            </div>

            {/* Social Share Buttons */}
            <SocialShareButtonsBlog bookTitle={post.title} />
            
            {/* Reviews Section */}
            <div className="mt-12">
                <h2 className="font-serif text-3xl font-semibold text-stone-800 border-b pb-3 mb-6">{L.reviews}</h2>
                <BlogReviews postId={post.id} /> 
            </div>
            
        </div>
    );
}