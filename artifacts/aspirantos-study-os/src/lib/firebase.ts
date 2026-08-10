import { getApp, getApps, initializeApp } from "firebase/app";
import {
  browserLocalPersistence,
  getAuth,
  setPersistence,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getFunctions } from "firebase/functions";

const firebaseConfig = {
  apiKey: "AIzaSyDom3kw9jyLymvGKZF_OrVVMZzyVVK64FY",
  authDomain: "iitd-508f1.firebaseapp.com",
  projectId: "iitd-508f1",
  storageBucket: "iitd-508f1.firebasestorage.app",
  messagingSenderId: "300741936630",
  appId: "1:300741936630:web:51977669d198e8f652b3d7",
};

export const firebaseApp = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);
export const storage = getStorage(firebaseApp);
export const functions = getFunctions(firebaseApp);

// Keep the session available after refresh and across browser restarts.
export const authPersistence = setPersistence(auth, browserLocalPersistence);
