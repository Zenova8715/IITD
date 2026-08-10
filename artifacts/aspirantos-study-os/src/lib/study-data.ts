import {
  addDoc,
  collection,
  deleteField,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';

export type StudyCollection =
  | 'tasks'
  | 'timetable'
  | 'studySessions'
  | 'journals'
  | 'mockTests'
  | 'mistakes'
  | 'revisions';

export type CustomPreparationTarget = {
  examName: string;
  examDate?: string;
  goal: string;
  targetScore?: string;
  details?: string;
};

const userDoc = (uid: string) => doc(db, 'users', uid);
const userCollection = (uid: string, name: StudyCollection) =>
  collection(db, 'users', uid, name);

export async function saveUserProfile(uid: string, data: DocumentData) {
  await setDoc(userDoc(uid), { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

export async function getUserProfile(uid: string) {
  const snapshot = await getDoc(userDoc(uid));
  return snapshot.exists() ? snapshot.data() : null;
}

export async function getCustomPreparationTarget(uid: string): Promise<CustomPreparationTarget | null> {
  const profile = await getUserProfile(uid);
  const rawTarget = profile?.customTarget;
  if (!rawTarget || typeof rawTarget !== 'object') return null;
  const target = rawTarget as Record<string, unknown>;
  if (typeof target.examName !== 'string' || typeof target.goal !== 'string') return null;
  return {
    examName: target.examName,
    examDate: typeof target.examDate === 'string' && target.examDate ? target.examDate : undefined,
    goal: target.goal,
    targetScore: typeof target.targetScore === 'string' && target.targetScore ? target.targetScore : undefined,
    details: typeof target.details === 'string' && target.details ? target.details : undefined,
  };
}

export async function saveCustomPreparationTarget(
  uid: string,
  target: CustomPreparationTarget,
) {
  await saveUserProfile(uid, {
    customTarget: target,
    // Keep the existing admin profile view useful for custom targets too.
    examTarget: target.examName,
  });
}

export async function deleteCustomPreparationTarget(uid: string) {
  await updateDoc(userDoc(uid), {
    customTarget: deleteField(),
    examTarget: deleteField(),
    updatedAt: serverTimestamp(),
  });
}

export async function createStudyRecord(
  uid: string,
  name: StudyCollection,
  data: DocumentData,
) {
  return addDoc(userCollection(uid, name), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateStudyRecord(
  uid: string,
  name: StudyCollection,
  recordId: string,
  data: DocumentData,
) {
  await updateDoc(doc(db, 'users', uid, name, recordId), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteStudyRecord(
  uid: string,
  name: StudyCollection,
  recordId: string,
) {
  await deleteDoc(doc(db, 'users', uid, name, recordId));
}

export async function listStudyRecords(uid: string, name: StudyCollection) {
  const snapshot = await getDocs(query(userCollection(uid, name), orderBy('createdAt', 'desc')));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

export function subscribeToStudyRecords(
  uid: string,
  name: StudyCollection,
  onChange: (records: Array<DocumentData & { id: string }>) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(userCollection(uid, name), orderBy('createdAt', 'desc')),
    (snapshot) => onChange(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))),
    onError,
  );
}