'use client';

import { useState } from 'react';
// IMPORTANT: Make sure the path to your email module is correct
import { sendEmail } from '../components/lib/email'; 

export default function TestEmailPage() {
    // State for the form inputs
    const [to, setTo] = useState('');
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');

    // State to manage the UI feedback (loading, success, error)
    const [status, setStatus] = useState('idle'); // 'idle', 'sending', 'success', 'error'
    const [statusMessage, setStatusMessage] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault(); // Prevent the form from reloading the page
        
        // 1. Set status to sending and clear previous messages
        setStatus('sending');
        setStatusMessage('Sending email...');

        try {
            // 2. Call the reusable sendEmail function with the form data
            await sendEmail(to, subject, message);

            // 3. Handle success
            setStatus('success');
            setStatusMessage('Email sent successfully!');
            
            // Clear the form on success
            setTo('');
            setSubject('');
            setMessage('');

        } catch (error) {
            // 4. Handle any errors
            console.error("Failed to send email:", error);
            setStatus('error');
            setStatusMessage(error.message || 'An unknown error occurred.');
        }
    };

    // Helper to determine status message color
    const getStatusColor = () => {
        switch (status) {
            case 'sending': return 'text-blue-600';
            case 'success': return 'text-green-600';
            case 'error': return 'text-red-600';
            default: return 'text-gray-500';
        }
    };

    return (
        <main className="flex items-center justify-center min-h-screen bg-gray-50">
            <div className="w-full max-w-lg p-8 space-y-8 bg-white rounded-xl shadow-lg">
                <div className="text-center">
                    <h1 className="text-3xl font-bold text-gray-800">Email Sender Test</h1>
                    <p className="mt-2 text-gray-500">A simple page to test the email sending functionality.</p>
                </div>
                
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label htmlFor="to-email" className="block text-sm font-medium text-gray-700">To:</label>
                        <input
                            id="to-email"
                            type="email"
                            value={to}
                            onChange={(e) => setTo(e.target.value)}
                            required
                            className="w-full px-3 py-2 mt-1 text-gray-700 bg-gray-100 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            placeholder="recipient@example.com"
                        />
                    </div>
                    <div>
                        <label htmlFor="subject" className="block text-sm font-medium text-gray-700">Subject:</label>
                        <input
                            id="subject"
                            type="text"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            required
                            className="w-full px-3 py-2 mt-1 text-gray-700 bg-gray-100 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            placeholder="Your subject line"
                        />
                    </div>
                    <div>
                        <label htmlFor="message" className="block text-sm font-medium text-gray-700">Message:</label>
                        <textarea
                            id="message"
                            rows="5"
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            required
                            className="w-full px-3 py-2 mt-1 text-gray-700 bg-gray-100 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            placeholder="Write your message here..."
                        />
                    </div>
                    <div>
                        <button
                            type="submit"
                            disabled={status === 'sending'}
                            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-300 disabled:cursor-not-allowed"
                        >
                            {status === 'sending' ? 'Sending...' : 'Send Email'}
                        </button>
                    </div>
                </form>

                {status !== 'idle' && (
                    <div className="text-center">
                        <p className={`text-sm font-medium ${getStatusColor()}`}>
                            {statusMessage}
                        </p>
                    </div>
                )}
            </div>
        </main>
    );
}
