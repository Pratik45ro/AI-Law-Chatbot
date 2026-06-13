
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDC9xprZI-Q5V6P2OqkV-e5SSZNQSKgdww",
  authDomain: "lawmate-bd8ab.firebaseapp.com",
  projectId: "lawmate-bd8ab",
  storageBucket: "lawmate-bd8ab.firebasestorage.app",
  messagingSenderId: "1048545942993",
  appId: "1:1048545942993:web:8ec91fb2b990edf69394f0",
  measurementId: "G-YFDSW072LD"
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
