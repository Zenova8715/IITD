import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

const ownerEmail = (process.env.OWNER_EMAIL || "voidfury1527@gmail.com")
  .trim()
  .toLowerCase();
const ownerPassword = process.env.OWNER_PASSWORD;
const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

if (!ownerPassword) {
  throw new Error("OWNER_PASSWORD must be set as a secret before bootstrapping.");
}

if (!serviceAccountJson) {
  throw new Error(
    "FIREBASE_SERVICE_ACCOUNT_JSON must be set as a secret before bootstrapping.",
  );
}

let serviceAccount;
try {
  serviceAccount = JSON.parse(serviceAccountJson);
} catch {
  throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON.");
}

const app =
  getApps()[0] ||
  initializeApp({
    credential: cert(serviceAccount),
  });
const auth = getAuth(app);
const db = getFirestore(app);

let user;
try {
  user = await auth.getUserByEmail(ownerEmail);
  user = await auth.updateUser(user.uid, {
    email: ownerEmail,
    password: ownerPassword,
    emailVerified: true,
    disabled: false,
  });
  console.log(`Updated owner account ${ownerEmail}.`);
} catch (error) {
  if (error?.code !== "auth/user-not-found") throw error;
  user = await auth.createUser({
    email: ownerEmail,
    password: ownerPassword,
    emailVerified: true,
    displayName: "Owner",
  });
  console.log(`Created owner account ${ownerEmail}.`);
}

await auth.setCustomUserClaims(user.uid, { admin: true });
await db.collection("admins").doc(user.uid).set(
  {
    role: "admin",
    email: ownerEmail,
    displayName: user.displayName || "Owner",
    updatedAt: FieldValue.serverTimestamp(),
  },
  { merge: true },
);
await db.collection("users").doc(user.uid).set(
  {
    displayName: user.displayName || "Owner",
    email: ownerEmail,
    examTarget: "NEET",
    dailyGoalMinutes: 240,
    updatedAt: FieldValue.serverTimestamp(),
  },
  { merge: true },
);

console.log(`Owner admin access is ready for /admin (uid ${user.uid}).`);