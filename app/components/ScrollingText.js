// app/components/ScrollingText.js

export default function ScrollingText({ text }) {
  // Don't render anything if there's no text
  if (!text) {
    return null;
  }

  return (
    <div 
      className="bg-amber-100 text-amber-800 py-2.5 px-4 rounded-lg shadow-sm my-2" 
      role="alert"
    >
      {/* We use the <marquee> tag here. 
        While it's "deprecated" in HTML5, all browsers still support it, 
        and it's the simplest, most reliable way to achieve this effect 
        without complex CSS or library setup.
      */}
      <marquee behavior="scroll" direction="left" scrollamount="6">
        <i className="fas fa-bullhorn mx-3"></i>
        <span className="font-semibold">{text}</span>
      </marquee>
    </div>
  );
}