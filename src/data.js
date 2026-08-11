// ---------- Firestore data layer (replaces v9's localStorage) ----------

const FieldValue = firebase.firestore.FieldValue;

// Recruiters see only their own leads; managers see everyone's. Returns an
// unsubscribe function. cb receives the full leads array on every change,
// sorted newest-first the same way v9's pipeline expected.
function subscribeLeads(role, uid, cb, onError) {
  let q = db.collection("leads");
  if (role !== "manager") q = q.where("ownerId", "==", uid);
  return q.onSnapshot(
    (snap) => {
      const leads = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      cb(leads);
    },
    (err) => { if (onError) onError(err); else console.error(err); }
  );
}

function subscribeUsers(cb, onError) {
  return db.collection("users").onSnapshot(
    (snap) => cb(snap.docs.map((d) => ({ uid: d.id, ...d.data() }))),
    (err) => { if (onError) onError(err); else console.error(err); }
  );
}

async function addLead(lead, actor) {
  const doc = {
    ...lead,
    ownerId: actor.uid,
    ownerName: actor.name,
    createdBy: actor.uid,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };
  return db.collection("leads").add(doc);
}

// Applies a field patch (stage, nextTouch, notes, ...) and appends one or
// more activity-log entries in a single atomic write, so history never
// drifts from the fields it explains. logEntry may be a single entry object
// or an array of entries (e.g. logging both sides of an exchange at once).
function updateLead(leadId, patch, logEntry) {
  const update = { ...patch, updatedAt: FieldValue.serverTimestamp() };
  if (logEntry) {
    const entries = (Array.isArray(logEntry) ? logEntry : [logEntry]).map((e) => ({ date: todayStr(), ...e }));
    update.log = FieldValue.arrayUnion(...entries);
  }
  return db.collection("leads").doc(leadId).update(update);
}

function logActivity(leadId, logEntry) {
  return db.collection("leads").doc(leadId).update({
    updatedAt: FieldValue.serverTimestamp(),
    log: FieldValue.arrayUnion({ date: todayStr(), ...logEntry }),
  });
}

function reassignLead(leadId, newOwner, actor) {
  return updateLead(
    leadId,
    { ownerId: newOwner.uid, ownerName: newOwner.name },
    {
      type: "reassign",
      actorId: actor.uid,
      actorName: actor.name,
      text: `Reassigned to ${newOwner.name} by ${actor.name}`,
    }
  );
}

// Calls the server-side admin function (Firebase Admin SDK) so recruiter
// accounts are created without ever exposing an admin credential to the
// browser. Manager-only; the function itself re-checks the caller's role.
async function createTeamMember({ name, email, password, role }) {
  const idToken = await currentIdToken();
  const res = await fetch("/.netlify/functions/admin-create-user", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + idToken },
    body: JSON.stringify({ name, email, password, role }),
  });
  const data = await res.json();
  if (!res.ok || data.error) throw new Error(data.error || "Could not create the account");
  return data;
}
