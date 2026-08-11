// ---------- auth (Firebase Auth, email+password only, no self-signup UI anywhere) ----------

function login(email, password) {
  return auth.signInWithEmailAndPassword(email, password);
}

function logout() {
  return auth.signOut();
}

// Fires cb(null) when signed out, or cb({uid, email, name, role}) once the
// users/{uid} role doc has been fetched. If the Auth account exists but has
// no users/{uid} doc (shouldn't happen once bootstrapped correctly, since
// the admin function creates both together), cb gets role: null so the UI
// can show a clear "no access" state instead of silently misbehaving.
function onAuthChange(cb) {
  return auth.onAuthStateChanged(async (user) => {
    if (!user) { cb(null); return; }
    try {
      const snap = await db.collection("users").doc(user.uid).get();
      const data = snap.exists ? snap.data() : {};
      cb({
        uid: user.uid,
        email: user.email,
        name: data.name || user.email,
        role: data.role || null,
      });
    } catch (e) {
      cb({ uid: user.uid, email: user.email, name: user.email, role: null, error: String(e) });
    }
  });
}

async function currentIdToken() {
  const user = auth.currentUser;
  if (!user) throw new Error("Not signed in");
  return user.getIdToken();
}
