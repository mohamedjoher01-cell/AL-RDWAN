
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAVdMMnbuIy6vD-_NzGu7T40HekZjAipFI",
  authDomain: "al--rdwan.firebaseapp.com",
  projectId: "al--rdwan",
  storageBucket: "al--rdwan.firebasestorage.app",
  messagingSenderId: "152967336180",
  appId: "1:152967336180:web:6e3a4834a584700ddb0ea1"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };
