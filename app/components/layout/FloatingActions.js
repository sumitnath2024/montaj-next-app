// components/layout/FloatingActions.js
export default function FloatingActions() {
  return (
    <a 
      href="https://wa.me/918420080346" 
      target="_blank" 
      rel="noopener noreferrer"
      className="fixed bottom-6 left-6 z-50 flex items-center justify-center w-14 h-14 bg-green-500 text-white rounded-full shadow-lg hover:bg-green-600 transition-all hover:scale-110"
    >
      <i className="fab fa-whatsapp text-3xl"></i>
    </a>
  );
}