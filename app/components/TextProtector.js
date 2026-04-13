"use client";

export default function TextProtector({ children, className = "" }) {
    return (
        <div 
            className={`select-none ${className}`}
            onContextMenu={(e) => e.preventDefault()} 
            onCopy={(e) => e.preventDefault()}
        >
            {children}
        </div>
    );
}