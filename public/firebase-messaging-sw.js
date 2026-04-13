// public/firebase-messaging-sw.js

// Import the v8 scripts
importScripts("https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js");
importScripts("https://www.gstatic.com/firebasejs/8.10.1/firebase-messaging.js");

// Your web app's Firebase configuration
// !! IMPORTANT: Copy these values directly from your .env.local file
const firebaseConfig = {
  apiKey: "AIzaSyDa8M4XlmFJ2l_o7PoI-01K5lrwVX2DOho",
  authDomain: "montaj-89fe5.firebaseapp.com",
  projectId: "montaj-89fe5",
  storageBucket: "montaj-89fe5.firebasestorage.app",
  messagingSenderId: "983504265114",
  appId: "1:983504265114:web:33551ff2adf676e9002423",
};

// Initialize Firebase
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

// Get the messaging service
const messaging = firebase.messaging();

// Optional: Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log(
    "[firebase-messaging-sw.js] Received background message ",
    payload
  );

  // Customize notification here
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: "/favicon.ico", // Optional: Add an icon
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});