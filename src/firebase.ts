/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  onAuthStateChanged
} from "firebase/auth";

// Default client configuration provided by the user
const firebaseConfig = {
  apiKey: "AIzaSyCfAKA2fL-aTV5WRkKEpTLMC1nQegybGgY",
  authDomain: "expiry-alert-26-a9703.firebaseapp.com",
  projectId: "expiry-alert-26-a9703",
  storageBucket: "expiry-alert-26-a9703.firebasestorage.app",
  messagingSenderId: "553622522256",
  appId: "1:553622522256:web:80962faea9f7d1a62b0b15",
  measurementId: "G-5LSJSZEEE4"
};

// Initialize Firebase App
export const app = initializeApp(firebaseConfig);

// Initialize Firestore
export const db = getFirestore(app);

// Initialize Firebase Auth
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged
};

// Initialize Analytics safely inside Try-Catch to prevent failures in sandboxed iframe environments
export let analytics: any = null;
try {
  if (typeof window !== "undefined" && typeof window.document !== "undefined") {
    analytics = getAnalytics(app);
    console.log("[Firebase] Client Analytics initialized successfully.");
  }
} catch (error) {
  console.warn("[Firebase] Client Analytics is not supported or blocked in this browser context:", error);
}

/**
 * Dynamically fetches and overrides Firebase configuration from the backend
 */
export async function fetchLiveFirebaseConfig() {
  try {
    const res = await fetch('/api/firebase-config');
    if (res.ok) {
      const data = await res.json();
      console.log("[Firebase] Dynamically loaded live Firebase config from server:", data);
      return data;
    }
  } catch (error) {
    console.warn("[Firebase] Dynamic configuration retrieval failed. Falling back to static build configuration:", error);
  }
  return firebaseConfig;
}
