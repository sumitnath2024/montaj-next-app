'use client';
// This path assumes your firebase/config.js file is at the root of your project.
import { auth } from '../../../firebase/config';
import { getFunctions, httpsCallable } from 'firebase/functions';

// We can reliably get the Firebase app instance from any initialized service.
const app = auth.app;
const functions = getFunctions(app);

// --- SECURITY WARNING ---
// This current approach sends an access token to the client-side (the browser).
// A more secure method is to have a single Cloud Function that handles the entire
// process of creating and sending the email on the server, without ever exposing
// tokens to the browser.

// Calls the Cloud Function to get the token
async function getAccessTokenFromBackend() {
    // Ensure a user is logged in before attempting to call the function
    if (!auth.currentUser) {
        throw new Error("Authentication Error: No user is signed in. Please sign in to send an email.");
    }

    const getGoogleAccessToken = httpsCallable(functions, 'getGoogleAccessToken');
    try {
        const result = await getGoogleAccessToken();
        const accessToken = result.data.accessToken;
        if (!accessToken) {
            throw new Error("The Cloud Function executed, but did not return an access token.");
        }
        return accessToken;
    } catch (error) {
        // --- UPDATED ERROR HANDLING ---
        // This provides more specific details about why the Cloud Function call failed.
        // Check your browser's developer console for this detailed object.
        console.error("A detailed error occurred while calling the 'getGoogleAccessToken' Cloud Function:", error);
        
        let errorMessage = `Could not get access token from backend: ${error.message}`;
        if (error.code) {
            // This code is the most important part for debugging (e.g., 'unauthenticated', 'permission-denied')
            errorMessage = `Could not get access token. Firebase Error Code: ${error.code}. Message: ${error.message}`;
        }
        
        // Log details if they exist for more context
        if (error.details) {
            console.error("Firebase Function error details:", error.details);
        }

        throw new Error(errorMessage);
    }
}

// Uses the token to call the Gmail API from the client
export async function sendEmail(toEmail, subject, messageBody) {
    let accessToken;
    try {
        accessToken = await getAccessTokenFromBackend();
    } catch (error) {
        // The detailed error from the function above is passed up
        console.error(error);
        throw error; // Pass the error up to be handled by the component
    }

    const fromEmail = 'Montaj.publisher@gmail.com';
    const bccRecipient = 'byanjonbornokgr@gmail.com';

    const emailLines = [
        `From: ${fromEmail}`,
        `To: ${toEmail}`,
        `Bcc: ${bccRecipient}`,
        'Content-type: text/html;charset=utf-8',
        'MIME-Version: 1.0',
        `Subject: ${subject}`,
        '',
        messageBody
    ];

    const email = emailLines.join('\r\n');
    
    // Unicode-safe Base64 encoding for the email body
    const base64EncodedEmail = btoa(unescape(encodeURIComponent(email))).replace(/\+/g, '-').replace(/\//g, '_');

    try {
        const sendResponse = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                'raw': base64EncodedEmail
            })
        });

        const sendData = await sendResponse.json();
        if (!sendResponse.ok) {
            const errorMessage = sendData.error?.message || 'Unknown Gmail API error';
            throw new Error(`Gmail API Error: ${errorMessage}`);
        }

        console.log('Email sent successfully!', sendData);
        return sendData; // Return success data

    } catch (fetchError) {
        console.error("Error during email fetch operation:", fetchError);
        throw fetchError; // Re-throw the error to be caught by the calling component
    }
}

