const functions = require("firebase-functions");
const express = require("express");
const cors = require("cors");
const axios = require("axios");
const crypto = require("crypto");
const qs = require("qs");
const fs = require("fs");
const path = require("path");
const admin = require("firebase-admin");
const { SecretManagerServiceClient } = require("@google-cloud/secret-manager");

// --- Secure Secret Management Initialization ---
const secretManagerClient = new SecretManagerServiceClient();
const projectId = process.env.GCLOUD_PROJECT;
const config = {};
let isSecretsInitialized = false;

async function initializeSecrets() {
    // This list must match the secret names in your Google Secret Manager
    const secretNames = [
        "MPH_PHONEPE_CLIENT_ID", "MPH_PHONEPE_CLIENT_SECRET", "MPH_PHONEPE_MERCHANT_ID",
        "MPH_FAST2SMS_API_KEY", "MPH_GOOGLE_PLACES_API_KEY", "MPH_GOOGLE_OAUTH_CLIENT_ID",
        "MPH_GOOGLE_OAUTH_CLIENT_SECRET", "MPH_GOOGLE_OAUTH_REFRESH_TOKEN"
    ];

    console.log("Initializing secrets for application...");
    const promises = secretNames.map(async(secretName) => {
        try {
            const name = `projects/${projectId}/secrets/${secretName}/versions/latest`;
            const [version] = await secretManagerClient.accessSecretVersion({ name });
            const value = version.payload.data.toString('utf8');
            // This removes the "MPH_" prefix for easier use in the code
            const configKey = secretName.replace('MPH_', '');
            config[configKey] = value;
        } catch (error) {
            console.error(`🔥 Failed to load secret: ${secretName}`, error);
            throw new Error(`Could not initialize secrets. Failed on: ${secretName}`);
        }
    });
    await Promise.all(promises);
    console.log("✅ All application secrets initialized successfully.");
}

// This helper function ensures we only fetch secrets once per function instance
const ensureSecretsInitialized = async () => {
    if (!isSecretsInitialized) {
        await initializeSecrets();
        isSecretsInitialized = true;
    }
};
// --- End of Secret Management ---

admin.initializeApp();
const db = admin.firestore();

const app = express();

// --- Secure CORS Configuration ---
// Define your allowed origins
const allowedOrigins = [
    "https://www.montajpublishinghouse.in",
    "https://montaj-89fe5.web.app", // Your Firebase hosting URL
    // Add localhost URLs for development and emulator testing
    "http://localhost:3000",
    "http://localhost:5000", 
    "http://127.0.0.1:5000"
];

app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);

        if (allowedOrigins.indexOf(origin) === -1) {
            const msg = "The CORS policy for this site does not allow access from the specified Origin.";
            return callback(new Error(msg), false);
        }
        return callback(null, true);
    },
}));
// --- End of CORS Configuration ---


app.use(express.json());

// --- PhonePe Configuration ---
const CLIENT_VERSION = "1";
const GRANT_TYPE = "client_credentials";
const AUTH_TOKEN_URL = `https://api.phonepe.com/apis/identity-manager/v1/oauth/token`;
const INITIATE_PAYMENT_URL = `https://api.phonepe.com/apis/pg/checkout/v2/pay`;

function generateSignature(payload) {
    // UPDATED: Using fetched secret
    return crypto.createHash("sha256").update(payload + config.PHONEPE_CLIENT_SECRET).digest("hex");
}

function logTransaction(tag, data) {
    console.log("===================================================");
    console.log(`[${tag}]`, JSON.stringify(data, null, 2));
    console.log("===================================================");
    functions.logger.info(`[${tag}]`, data);
}

/**
 * [REFACTORED] Internal helper to get PhonePe Token.
 * This avoids function-to-function HTTP calls.
 */
async function getPhonePeToken() {
    // This function assumes ensureSecretsInitialized() has already been called
    // by the main exported function handler.
    try {
        const data = qs.stringify({
            client_id: config.PHONEPE_CLIENT_ID,
            client_version: CLIENT_VERSION,
            client_secret: config.PHONEPE_CLIENT_SECRET,
            grant_type: GRANT_TYPE,
        });
        const axiosConfig = {
            method: "post",
            url: AUTH_TOKEN_URL,
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            data: data,
        };
        const response = await axios(axiosConfig);
        const accessToken = response.data.access_token;
        logTransaction("FETCH AUTH TOKEN SUCCESS", { accessToken });
        return accessToken;
    } catch (error) {
        logTransaction("FETCH AUTH TOKEN ERROR", error.response ? error.response.data : error.message);
        // Re-throw the error to be caught by the calling endpoint
        const errorDetails = error.response ? error.response.data : error.message;
        throw new Error(JSON.stringify(errorDetails));
    }
}

// --- API Endpoints (all consolidated into 'app') ---

/**
 * [MOVED] Endpoint to fetch PhonePe auth token.
 * Now part of the main 'api' Express app.
 */
app.get("/fetchAuthToken", async (req, res) => {
    try {
        const accessToken = await getPhonePeToken();
        res.status(200).send({ message: "Access Token retrieved successfully.", accessToken });
    } catch (error) {
        res.status(500).send({
            error: "Failed to retrieve PhonePe access token.",
            details: error.message,
        });
    }
});

app.post("/initiate-payment", async (req, res) => {
    try {
        const { amount, transactionId, authToken } = req.body;
        const payload = {
            merchantOrderId: transactionId,
            amount: amount * 100,
            paymentFlow: {
                type: "PG_CHECKOUT",
                message: "Payment message used for collect requests",
                merchantUrls: {
                    redirectUrl: `https://www.montajpublishinghouse.in/payment-success?payment=success&txnId=${transactionId}`
                }
            }
        };
        const response = await axios.post(INITIATE_PAYMENT_URL, payload, {
            headers: {
                "Content-Type": "application/json",
                "Authorization": `O-Bearer ${authToken}`,
            },
        });
        logTransaction("PAYMENT INITIATION RESPONSE", response.data);
        if (response.data.state === "PENDING" && response.data.redirectUrl) {
            res.json({ success: true, redirectUrl: response.data.redirectUrl });
        } else {
            res.status(400).json({ error: "Payment initiation failed.", details: response.data });
        }
    } catch (error) {
        console.error("Payment Initiation Error:", error.response ? error.response.data : error.message);
        res.status(500).json({ error: error.message });
    }
});
app.post("/initiate-payment-ebook", async (req, res) => {
    try {
        const { amount, transactionId, authToken } = req.body;
        const payload = {
            merchantOrderId: transactionId,
            amount: amount * 100,
            paymentFlow: {
                type: "PG_CHECKOUT",
                message: "Payment message used for collect requests",
                merchantUrls: {
                    redirectUrl: `https://www.montajpublishinghouse.in/payment-success-ebook?payment=success&txnId=${transactionId}`
                }
            }
        };
        const response = await axios.post(INITIATE_PAYMENT_URL, payload, {
            headers: {
                "Content-Type": "application/json",
                "Authorization": `O-Bearer ${authToken}`,
            },
        });
        logTransaction("PAYMENT INITIATION RESPONSE", response.data);
        if (response.data.state === "PENDING" && response.data.redirectUrl) {
            res.json({ success: true, redirectUrl: response.data.redirectUrl });
        } else {
            res.status(400).json({ error: "Payment initiation failed.", details: response.data });
        }
    } catch (error) {
        console.error("Payment Initiation Error:", error.response ? error.response.data : error.message);
        res.status(500).json({ error: error.message });
    }
});

app.post("/initiate-subscription-payment", async (req, res) => {
    try {
        const { transactionId, authToken } = req.body;
        const subscriptionAmount = 1;
        const payload = {
            merchantOrderId: transactionId,
            amount: subscriptionAmount * 100,
            paymentFlow: {
                type: "PG_CHECKOUT",
                message: "Montaj Publishing House Subscription",
                merchantUrls: {
                    redirectUrl: `https://www.montajpublishinghouse.in/subscription-success.html?payment=success&txnId=${transactionId}`
                }
            }
        };
        const response = await axios.post(INITIATE_PAYMENT_URL, payload, {
            headers: {
                "Content-Type": "application/json",
                "Authorization": `O-Bearer ${authToken}`,
            },
        });
        logTransaction("SUBSCRIPTION INITIATION RESPONSE", response.data);
        if (response.data.state === "PENDING" && response.data.redirectUrl) {
            res.json({ success: true, redirectUrl: response.data.redirectUrl });
        } else {
            res.status(400).json({ error: "Subscription initiation failed.", details: response.data });
        }
    } catch (error) {
        console.error("Subscription Initiation Error:", error.response ? error.response.data : error.message);
        res.status(500).json({ error: "An error occurred during subscription initiation." });
    }
});

/**
 * [IMPROVED] Check payment status.
 * Now calls internal getPhonePeToken() function directly.
 */
app.get("/check-payment-status/:orderId", async (req, res) => {
    try {
        const { orderId } = req.params;
        const CHECK_STATUS_URL = `https://api.phonepe.com/apis/pg/checkout/v2/order/${orderId}/status`;
        
        // [REFACTORED] Call internal function instead of a new HTTP request
        const accessToken = await getPhonePeToken();

        const response = await axios.get(CHECK_STATUS_URL, {
            headers: {
                "Content-Type": "application/json",
                "Authorization": `O-Bearer ${accessToken}`
            }
        });
        logTransaction("PAYMENT STATUS RESPONSE", response.data);
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

/**
 * [MOVED] Endpoint to send SMS.
 * Now part of the main 'api' Express app.
 */
app.post("/sendClientSms", async (req, res) => {
    // ensureSecretsInitialized() is called by the main 'api' export
    const { number, message } = req.body;
    console.info("sendClientSms: Received:", { number, message });
    if (!number || !message) {
        return res.status(400).json({ error: "Provide both message and number" });
    }
    const settings = {
        method: "POST",
        url: "https://www.fast2sms.com/dev/bulkV2",
        headers: {
            authorization: config.FAST2SMS_API_KEY, // Using fetched secret
            "Content-Type": "application/json",
        },
        data: {
            message: message,
            language: "english",
            route: "q",
            numbers: Array.isArray(number) ? number.join(",") : number,
        },
    };
    console.info("sendClientSms: Request settings:", settings);
    try {
        const response = await axios(settings);
        console.info("sendClientSms: Response:", response.data);
        if (!response.data || response.data.return === false) {
            return res.status(502).json({
                error: "Fast2SMS API returned failure",
                details: response.data,
            });
        }
        return res.status(200).json({ success: true, response: response.data });
    } catch (err) {
        console.error("sendClientSms: Error:", err);
        const details = err.response?.data || err.message || err;
        return res.status(500).json({
            error: "Error sending SMS",
            details,
        });
    }
});


app.get("/get-google-reviews", async (req, res) => {
    try {
        const placeId = req.query.placeId || "ChIJ0efGCtud-DkRlTa4q2OA_Fs";
        if (!placeId) {
            return res.status(400).json({ error: "Missing placeId" });
        }
        // UPDATED: Using fetched secret
        const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,rating,reviews,formatted_address&key=${config.GOOGLE_PLACES_API_KEY}`;
        const response = await axios.get(url);
        if (!response.data.result) {
            return res.status(404).json({ error: "Place not found or no reviews" });
        }
        res.json({
            name: response.data.result.name,
            address: response.data.result.formatted_address,
            rating: response.data.result.rating,
            reviews: response.data.result.reviews || [],
            googleUrl: `https://www.google.com/maps/place/?q=place_id:${placeId}`,
        });
    } catch (err) {
        res.status(500).json({ error: err.message || "Error fetching Google reviews" });
    }
});

function decrypt(encryptedText) {
    try {
        const key = 13;
        const decodedText = Buffer.from(encryptedText, 'base64').toString('binary');
        return [...decodedText].map(c => String.fromCharCode(c.charCodeAt(0) ^ key)).join('');
    } catch (e) {
        console.error("Decryption failed:", e);
        return null;
    }
}

app.get("/share", async (req, res) => {
    const encryptedId = decodeURIComponent(req.query.e);

    if (!encryptedId) {
        return res.status(400).send("Book ID is missing.");
    }

    try {
        const bookId = decrypt(encryptedId);
        if (!bookId) {
            return res.status(400).send("Invalid book ID format.");
        }
        const collectionName = "epub_library";
        const bookDoc = await db.collection(collectionName).doc(bookId).get();
        
        if (!bookDoc.exists) {
            console.error(`FAILED. Document with ID "${bookId}" does NOT exist in "${collectionName}".`);
            return res.status(404).send("Book not found.");
        }

        const book = bookDoc.data();
        const templatePath = path.join(__dirname, 'share.html');
        let htmlTemplate = fs.readFileSync(templatePath, 'utf8');

        const siteUrl = "https://www.montajpublishinghouse.in";
        const description = (book.description || `'${book.name}' লেখাটি পড়ুন, লিখেছেন ${book.author}`).substring(0, 150) + "...";

        let finalHtml = htmlTemplate
            .replace(/__BOOK_TITLE__/g, book.name)
            .replace(/__BOOK_DESCRIPTION__/g, description)
            .replace(/__BOOK_IMAGE_URL__/g, book.coverUrl)
            .replace(/__CANONICAL_URL__/g, `${siteUrl}/api/share?e=${encryptedId}`)
            .replace(/__REDIRECT_URL__/g, `${siteUrl}/digital-library.html?e=${encryptedId}`);

        res.set('Cache-Control', 'public, max-age=600, s-maxage=1200');
        res.status(200).send(finalHtml);

    } catch (error) {
        console.error("CRITICAL ERROR in /share route:", error);
        return res.status(500).send("Could not generate the share page due to an internal error.");
    }
});


// --- Callable Functions ---

exports.getGoogleAccessToken = functions.https.onCall(async (data, context) => {
    await ensureSecretsInitialized(); // Load secrets on first run
    try {
        // UPDATED: Using fetched secrets
        const clientId = config.GOOGLE_OAUTH_CLIENT_ID;
        const clientSecret = config.GOOGLE_OAUTH_CLIENT_SECRET;
        const refreshToken = config.GOOGLE_OAUTH_REFRESH_TOKEN;

        const response = await axios.post(
            "https://oauth2.googleapis.com/token",
            new URLSearchParams({
                client_id: clientId,
                client_secret: clientSecret,
                refresh_token: refreshToken,
                grant_type: "refresh_token",
            }), {
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                },
            }
        );
        if (response.data && response.data.access_token) {
            return { accessToken: response.data.access_token };
        } else {
            logTransaction("GET GOOGLE TOKEN UNEXPECTED RESPONSE", response.data);
            throw new functions.https.HttpsError(
                "internal",
                "Failed to retrieve access token from Google."
            );
        }
    } catch (error) {
        const errorData = error.response ? error.response.data : { message: error.message };
        logTransaction("GET GOOGLE TOKEN ERROR", errorData);
        throw new functions.https.HttpsError(
            "unknown",
            "An error occurred while fetching the Google access token.",
            errorData
        );
    }
});

exports.sendNotifications = functions.https.onCall(async (data, context) => {
    await ensureSecretsInitialized(); // Load secrets on first run
    const payload = data.data || data;
    console.log("   - Extracted payload:", payload);

    const { userIds, title, body } = payload;
    if (!Array.isArray(userIds) || userIds.length === 0 || !title || !body) {
        console.error("🔥 Validation failed. Missing data in payload.", { userIds, title, body });
        throw new functions.https.HttpsError('invalid-argument', 'Missing required data: userIds array, title, or body.');
    }
    console.log("✅ Validation passed.");
    let allTokens = [];
    
    const tokenToUserMap = {};

    console.log(`🔄 Fetching tokens for ${userIds.length} user(s)...`);

    const promises = userIds.map(userId =>
        admin.firestore().collection('users').doc(userId).get()
    );

    const userDocs = await Promise.all(promises);

    userDocs.forEach(doc => {
        if (doc.exists) {
            const userData = doc.data();
            if (userData.fcmTokens && userData.fcmTokens.length > 0) {
                console.log(`   - Found ${userData.fcmTokens.length} token(s) for user ${doc.id}`);
                allTokens = allTokens.concat(userData.fcmTokens);
                
                userData.fcmTokens.forEach(token => {
                    tokenToUserMap[token] = doc.id;
                });
            } else {
                console.log(`   - User ${doc.id} exists but has no FCM tokens.`);
            }
        } else {
            console.warn(`   - User with ID ${doc.id} not found.`);
        }
    });
    
    const uniqueTokens = [...new Set(allTokens)];
    console.log(`ℹ️ Total unique tokens collected: ${uniqueTokens.length}`);

    if (uniqueTokens.length === 0) {
        console.warn("No valid FCM tokens found for the selected users. Aborting.");
        return { success: false, message: "No valid FCM tokens found for the selected users." };
    }

    const message = {
        notification: {
            title: title,
            body: body,
        },
        android: {
            notification: {
                icon: 'ic_notification',
                imageUrl: 'https://www.montajpublishinghouse.in/img/logo.png'
            }
        },
        apns: {
            payload: {
                aps: {
                    'mutable-content': 1
                }
            },
            fcm_options: {
                image: 'https://www.montajpublishinghouse.in/img/logo.png'
            }
        },
        webpush: {
            notification: {
                icon: 'https://www.montajpublishinghouse.in/img/logo.png'
            }
        },
        tokens: uniqueTokens
    };
    console.log("✉️ Preparing to send multicast message:", JSON.stringify(message, null, 2));

    try {
        const response = await admin.messaging().sendEachForMulticast(message);
        const successCount = response.successCount;
        const failureCount = response.failureCount;

        if (failureCount > 0) {
            const failedTokens = [];
            response.responses.forEach((resp, idx) => {
                if (!resp.success) {
                    const failedToken = uniqueTokens[idx];
                    console.error(`   - Token failed: ${failedToken}, Error:`, resp.error);

                    const errorCode = resp.error.code;
                    if (errorCode === 'messaging/invalid-registration-token' ||
                        errorCode === 'messaging/registration-token-not-registered') {
                        failedTokens.push(failedToken);
                    }
                }
            });

            if (failedTokens.length > 0) {
                const updatesByUser = {};
                failedTokens.forEach(token => {
                    const userId = tokenToUserMap[token];
                    if (userId) {
                        if (!updatesByUser[userId]) {
                            updatesByUser[userId] = [];
                        }
                        updatesByUser[userId].push(token);
                    }
                });

                const deletionPromises = Object.keys(updatesByUser).map(userId => {
                    const tokensToRemove = updatesByUser[userId];
                    return admin.firestore().collection('users').doc(userId).update({
                        fcmTokens: admin.firestore.FieldValue.arrayRemove(...tokensToRemove)
                    });
                });

                try {
                    await Promise.all(deletionPromises);
                } catch (cleanupError) {
                    console.error("🔥 Error during token cleanup in Firestore:", cleanupError);
                }
            }
        }

        return {
            success: true,
            message: `Notification sent. Success: ${successCount}, Failure: ${failureCount}.`
        };

    } catch (error) {
        console.error("🔥 CRITICAL: Error sending notifications via FCM:", error);
        if (error.code === 'messaging/third-party-auth-error') {
            console.error("   - This might be an APNs configuration issue for iOS notifications.");
        }
        throw new functions.https.HttpsError('internal', 'An error occurred while sending notifications.');
    }
});


// --- Main API Export ---

/**
 * This single export handles all HTTP routes defined with `app.get` and `app.post`.
 * It ensures secrets are initialized *once* before any route is handled.
 */
exports.api = functions.https.onRequest(async (req, res) => {
    // This ensures secrets are ready before any request is handled by the Express app.
    await ensureSecretsInitialized();
    return app(req, res);
});