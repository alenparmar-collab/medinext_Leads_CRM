// Manager-only: creates a teammate's Firebase Auth account and their
// users/{uid} role doc together, so a role can never exist without a real
// login and vice versa. Uses the Firebase Admin SDK, which runs only here
// (server-side) and never ships an admin credential to the browser.
//
// Requires FIREBASE_SERVICE_ACCOUNT_JSON in Netlify environment variables:
// the full JSON key from Firebase console > Project settings > Service
// accounts > Generate new private key, pasted in as one line. See SETUP_V10.md.

import admin from "firebase-admin";

function getAdmin() {
  if (admin.apps.length) return admin;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not set in Netlify environment variables");
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(raw)) });
  return admin;
}

export async function handler(event) {
  const headers = { "Content-Type": "application/json" };
  if (event.httpMethod !== "POST")
    return { statusCode: 405, headers, body: JSON.stringify({ error: "POST only" }) };

  try {
    const adminSdk = getAdmin();
    const authHeader = event.headers.authorization || event.headers.Authorization || "";
    const idToken = authHeader.replace(/^Bearer\s+/i, "");
    if (!idToken) return { statusCode: 401, headers, body: JSON.stringify({ error: "Missing Authorization header" }) };

    const decoded = await adminSdk.auth().verifyIdToken(idToken);
    const db = adminSdk.firestore();
    const callerSnap = await db.collection("users").doc(decoded.uid).get();
    if (!callerSnap.exists || callerSnap.data().role !== "manager") {
      return { statusCode: 403, headers, body: JSON.stringify({ error: "Only a manager can create team accounts" }) };
    }

    const body = JSON.parse(event.body || "{}");
    const { name, email, password, role } = body;
    if (!name || !email || !password || !["manager", "recruiter"].includes(role)) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: "name, email, password, and a valid role are required" }) };
    }
    if (password.length < 6) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: "Password must be at least 6 characters" }) };
    }

    const newUser = await adminSdk.auth().createUser({ email, password, displayName: name });
    await db.collection("users").doc(newUser.uid).set({
      name, email, role, active: true,
      createdAt: adminSdk.firestore.FieldValue.serverTimestamp(),
      createdBy: decoded.uid,
    });

    return { statusCode: 200, headers, body: JSON.stringify({ ok: true, uid: newUser.uid }) };
  } catch (e) {
    const msg = e.code === "auth/email-already-exists" ? "That email already has an account." : String(e.message || e);
    return { statusCode: 500, headers, body: JSON.stringify({ error: msg }) };
  }
}
