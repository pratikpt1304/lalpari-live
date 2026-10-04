import { initializeApp, getApps, getApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getAuth, signInAnonymously, User } from "firebase/auth";

export const firebaseConfig = {
  apiKey: "AIzaSyBXN1ErJQMoBUEDnm29G4i-XHqIGPNZHkQ",
  authDomain: "lalpari-live.firebaseapp.com",
  projectId: "lalpari-live",
  storageBucket: "lalpari-live.firebasestorage.app",
  messagingSenderId: "589822355552",
  appId: "1:589822355552:web:6c9564dc269dd4a8d47b05",
  measurementId: "G-WDB55VF717",
};

// Initialize Firebase (Singleton pattern to prevent re-initialization during SSR/HMR)
export const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const auth = typeof window !== "undefined" ? getAuth(app) : null;

let authPromise: Promise<User | null> | null = null;

/**
 * Sign in anonymously if not already signed in before writing to RTDB.
 * Handles failures gracefully (e.g. offline or anonymous auth not enabled yet in console).
 */
export async function ensureAnonymousAuth(): Promise<User | null> {
  if (typeof window === "undefined" || !auth) return null;
  if (auth.currentUser) return auth.currentUser;
  if (authPromise) return authPromise;

  authPromise = (async () => {
    try {
      const cred = await signInAnonymously(auth);
      return cred.user;
    } catch (err) {
      console.warn("[Firebase Auth] Anonymous sign-in unavailable (offline/read-only mode active):", err);
      return null;
    } finally {
      authPromise = null;
    }
  })();

  return authPromise;
}

// Analytics is only supported in browser environment
export const getClientAnalytics = async () => {
  if (typeof window !== "undefined") {
    const supported = await isSupported();
    if (supported) {
      return getAnalytics(app);
    }
  }
  return null;
};

