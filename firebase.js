/**
 * SUSAMÁ® — Firebase Configuration & Shared Firestore Helpers
 * Imported by both index.html (guest invite lookup) and admin.html (invitee CRUD)
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  serverTimestamp,
  query,
  orderBy,
  where,
  limit
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDNeFhLt77fFSzl0CDcuswAXMzLAnV8Pts",
  authDomain: "invonline-43346.firebaseapp.com",
  projectId: "invonline-43346",
  storageBucket: "invonline-43346.firebasestorage.app",
  messagingSenderId: "513804572132",
  appId: "1:513804572132:web:7cdbefce03a0547f1be3f1",
  measurementId: "G-78MZ4MEGDW"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const INVITEES = "invitees";
const PUBLIC_RSVPS = "public_rsvps";

/**
 * Fetch a single invitee by Firestore document ID.
 * @param {string} id  Firestore doc ID
 * @returns {Promise<{id:string, name:string, category:'VIP'|'General', rsvpStatus:string}|null>}
 */
export async function getInvitee(id) {
  const ref = doc(db, INVITEES, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

/**
 * Fetch all invitees ordered by creation date (newest last).
 * @returns {Promise<Array>}
 */
export async function listInvitees() {
  const q = query(collection(db, INVITEES), orderBy("createdAt", "asc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/**
 * Create a new invitee document.
 * @param {string} name
 * @param {'VIP'|'General'} category
 * @returns {Promise<string>}  New document ID
 */
export async function createInvitee(name, category) {
  const ref = await addDoc(collection(db, INVITEES), {
    name,
    category,
    createdAt: serverTimestamp(),
    rsvpStatus: "pending",
    rsvpAt: null,
    email: null,
    guests: null,
    notes: null
  });
  return ref.id;
}

/**
 * Update RSVP details for an invitee.
 * @param {string} id  Firestore doc ID
 * @param {'accepted'|'declined'} status
 * @param {{email:string, guests:string, notes:string}} details
 */
export async function updateRsvp(id, status, details) {
  const ref = doc(db, INVITEES, id);
  await updateDoc(ref, {
    rsvpStatus: status,
    rsvpAt: serverTimestamp(),
    email: details.email || null,
    guests: parseInt(details.guests, 10) || 1,
    notes: details.notes || null
  });
}

/**
 * Save an RSVP submitted by a non-invitee (public/forwarded link) guest.
 * @param {{name:string, email:string, guests:string, notes:string, status:'accepted'|'declined'}} data
 * @returns {Promise<string>} New document ID
 */
export async function createPublicRsvp(data) {
  const ref = await addDoc(collection(db, PUBLIC_RSVPS), {
    name: data.name,
    email: data.email ? data.email.trim().toLowerCase() : null,
    guests: parseInt(data.guests, 10) || 1,
    notes: data.notes || null,
    rsvpStatus: data.status,
    rsvpAt: serverTimestamp()
  });
  return ref.id;
}

/**
 * Fetch a single public RSVP by Firestore document ID.
 * @param {string} id
 */
export async function getPublicRsvp(id) {
  const ref = doc(db, PUBLIC_RSVPS, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

/**
 * Find an existing public RSVP by email address.
 * @param {string} email
 */
export async function findPublicRsvpByEmail(email) {
  const normalized = (email || "").trim().toLowerCase();
  if (!normalized) return null;
  const q = query(collection(db, PUBLIC_RSVPS), where("email", "==", normalized), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...d.data() };
}

/**
 * Update an existing public RSVP document.
 * @param {string} id
 * @param {'accepted'|'declined'} status
 * @param {{name:string, email:string, guests:string, notes:string}} details
 */
export async function updatePublicRsvp(id, status, details) {
  const ref = doc(db, PUBLIC_RSVPS, id);
  await updateDoc(ref, {
    name: details.name,
    email: details.email ? details.email.trim().toLowerCase() : null,
    guests: parseInt(details.guests, 10) || 1,
    notes: details.notes || null,
    rsvpStatus: status,
    rsvpAt: serverTimestamp()
  });
}

/**
 * Fetch all public (non-invitee) RSVPs ordered by submission time.
 * @returns {Promise<Array>}
 */
export async function listPublicRsvps() {
  const q = query(collection(db, PUBLIC_RSVPS), orderBy("rsvpAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
