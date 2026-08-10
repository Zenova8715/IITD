import {
  useContext,
  useEffect,
  useState,
  createContext,
  type ReactNode,
} from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { auth, authPersistence } from "./firebase";
import { db } from "./firebase";
import { doc, getDoc } from "firebase/firestore";
import { getIdTokenResult } from "firebase/auth";
import { getUserProfile, saveUserProfile } from "./study-data";

type AuthContextValue = {
  user: User | null;
  profileName: string | null;
  isAdmin: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  logOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profileName, setProfileName] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let active = true;
    let hydrationId = 0;

    async function hydrateUser(nextUser: User | null) {
      const currentHydration = ++hydrationId;
      if (!nextUser) {
        if (active && currentHydration === hydrationId) {
          setUser(null);
          setProfileName(null);
          setIsAdmin(false);
          setLoading(false);
        }
        return;
      }

      if (active && currentHydration === hydrationId) {
        setUser(nextUser);
        setProfileName(nextUser.displayName?.trim() || null);
      }

      try {
        const [profile, tokenResult, adminDocument] = await Promise.all([
          getUserProfile(nextUser.uid),
          getIdTokenResult(nextUser),
          getDoc(doc(db, "admins", nextUser.uid)),
        ]);
        const resolvedAdmin =
          tokenResult.claims.admin === true || adminDocument.exists();
        const storedName =
          typeof profile?.displayName === "string"
            ? profile.displayName.trim()
            : "";
        const resolvedName =
          storedName || nextUser.displayName?.trim() || "Student";

        // Firestore is the source of truth for the name entered during signup.
        // Keep Firebase Auth's displayName in sync for other clients and fallbacks.
        if (storedName && nextUser.displayName !== storedName) {
          await updateProfile(nextUser, { displayName: storedName });
        } else if (!storedName && nextUser.displayName?.trim()) {
          await saveUserProfile(nextUser.uid, {
            displayName: nextUser.displayName.trim(),
            email: nextUser.email,
          });
        }

        if (active && currentHydration === hydrationId) {
          setProfileName(resolvedName);
          setIsAdmin(resolvedAdmin);
          setLoading(false);
        }
      } catch (profileError) {
        // Auth still works if a profile read is temporarily unavailable.
        // The Auth displayName remains a safe fallback until the next refresh.
        console.warn("Could not load the saved user profile.", profileError);
        if (active && currentHydration === hydrationId) {
          setProfileName(nextUser.displayName?.trim() || "Student");
          setIsAdmin(false);
          setLoading(false);
        }
      }
    }

    authPersistence
      .catch(() => undefined)
      .finally(() => {
        if (!active) return;
        unsubscribe = onAuthStateChanged(
          auth,
          (nextUser) => void hydrateUser(nextUser),
        );
      });
    return () => {
      active = false;
      hydrationId += 1;
      unsubscribe?.();
    };
  }, []);

  async function signIn(email: string, password: string) {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }

  async function signUp(name: string, email: string, password: string) {
    const credentials = await createUserWithEmailAndPassword(
      auth,
      email.trim(),
      password,
    );
    const normalizedName = name.trim();
    if (normalizedName) {
      await updateProfile(credentials.user, { displayName: normalizedName });
    }
    await saveUserProfile(credentials.user.uid, {
      displayName: normalizedName || "Student",
      email: credentials.user.email,
      examTarget: "NEET",
      dailyGoalMinutes: 240,
    });
    setProfileName(normalizedName || "Student");
  }

  async function logOut() {
    await signOut(auth);
  }

  return (
    <AuthContext.Provider
      value={{ user, profileName, isAdmin, loading, signIn, signUp, logOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
