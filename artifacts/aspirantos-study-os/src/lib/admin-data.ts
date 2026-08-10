import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
} from "firebase/firestore";
import { db } from "./firebase";

export type AdminUser = {
  uid: string;
  displayName: string;
  email: string;
  examTarget: string;
  dailyGoalMinutes: number;
  createdAt?: DocumentData["createdAt"];
  updatedAt?: DocumentData["updatedAt"];
};

export type PlatformSettings = {
  siteName: string;
  announcement: string;
  supportEmail: string;
  maintenanceMode: boolean;
};

const platformSettingsRef = doc(db, "platform", "settings");

export async function listUsers(): Promise<AdminUser[]> {
  const snapshot = await getDocs(collection(db, "users"));
  return snapshot.docs
    .map((item) => {
      const data = item.data();
      return {
        uid: item.id,
        displayName:
          typeof data.displayName === "string" ? data.displayName : "Student",
        email:
          typeof data.email === "string" ? data.email : "No email recorded",
        examTarget:
          typeof data.examTarget === "string" ? data.examTarget : "NEET",
        dailyGoalMinutes: Number(data.dailyGoalMinutes || 240),
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    })
    .sort((a, b) => {
      const aTime = a.updatedAt?.toMillis?.() ?? 0;
      const bTime = b.updatedAt?.toMillis?.() ?? 0;
      return bTime - aTime;
    });
}

export async function updateManagedUser(
  uid: string,
  data: Pick<AdminUser, "displayName" | "examTarget" | "dailyGoalMinutes">,
) {
  await updateDoc(doc(db, "users", uid), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function getPlatformSettings(): Promise<PlatformSettings> {
  const snapshot = await getDoc(platformSettingsRef);
  const data = snapshot.data() || {};
  return {
    siteName:
      typeof data.siteName === "string" ? data.siteName : "Aspirantos Study OS",
    announcement:
      typeof data.announcement === "string" ? data.announcement : "",
    supportEmail:
      typeof data.supportEmail === "string" ? data.supportEmail : "",
    maintenanceMode: Boolean(data.maintenanceMode),
  };
}

export async function savePlatformSettings(settings: PlatformSettings) {
  await setDoc(
    platformSettingsRef,
    {
      ...settings,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}
