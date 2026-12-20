// Optional live rooms. No network call until an authenticated player chooses a network action.
import {
  getFirestore,
  doc,
  setDoc,
  collection,
  getDoc,
  onSnapshot,
  limit,
  query,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { lessons } from './campus';
export interface Round {
  alias: string;
  score: number;
  errors: string;
  seconds: number;
}
export interface Session {
  code: string;
  lesson: string;
  seconds: number;
}
const room = (code: string) => doc(getFirestore(), 'previvaRooms', code);
export async function createLive(s: Session) {
  await setDoc(room(s.code), {
    lesson: s.lesson,
    seconds: s.seconds,
    host: getAuth().currentUser!.uid,
    expires: Timestamp.fromMillis(Date.now() + 3600000),
  });
}
export async function joinLive(code: string): Promise<Session> {
  const data = (await getDoc(room(code))).data();
  if (!data || !lessons.some((x) => x.id === data.lesson) || data.expires.toMillis() <= Date.now())
    throw Error('Sala no disponible');
  return { code, lesson: data.lesson, seconds: data.seconds };
}
export function watch(code: string, onRows: (r: Round[]) => void, onError: () => void) {
  return onSnapshot(
    query(collection(room(code), 'scores'), limit(100)),
    (ss) => onRows(ss.docs.map((d) => d.data() as Round)),
    onError,
  );
}
export async function submit(code: string, r: Round) {
  await setDoc(doc(room(code), 'scores', getAuth().currentUser!.uid), { ...r, at: serverTimestamp() });
}
