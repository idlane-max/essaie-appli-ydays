import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAESrpjScJL0gPPjPit-bJsS3rV9xebefs",
  authDomain: "oh-my-chat-926b5.firebaseapp.com",
  projectId: "oh-my-chat-926b5",
  storageBucket: "oh-my-chat-926b5.firebasestorage.app",
  messagingSenderId: "333233046916",
  appId: "1:333233046916:web:3ff95af8b793dcb35549d1",
  measurementId: "G-WHMPWC5DMH"
};

const app = initializeApp(firebaseConfig);

// Exportation des instances modulaires
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;