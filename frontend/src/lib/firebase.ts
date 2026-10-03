import { initializeApp, getApps, getApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";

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
