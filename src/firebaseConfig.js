// ---------- Firebase init (compat SDK, global namespace, no build step) ----------
//
// Fill these in from Firebase console → Project settings → Your apps → SDK setup
// and configuration → Config. These values are NOT secret (they identify the
// project, not authorize access on their own) — Firestore/Auth security comes
// from firestore.rules and Firebase Auth itself, not from hiding this object.
// See SETUP_V10.md for where to get each value.

const firebaseConfig = {
  apiKey: "REPLACE_WITH_FIREBASE_API_KEY",
  authDomain: "REPLACE_WITH_PROJECT_ID.firebaseapp.com",
  projectId: "REPLACE_WITH_PROJECT_ID",
  storageBucket: "REPLACE_WITH_PROJECT_ID.appspot.com",
  messagingSenderId: "REPLACE_WITH_SENDER_ID",
  appId: "REPLACE_WITH_APP_ID",
};

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();
