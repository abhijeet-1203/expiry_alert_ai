import { initializeServerFirebase } from './server_firebase';
import { collection, getDocs } from 'firebase/firestore';

async function verify() {
  const db = initializeServerFirebase();
  if (!db) {
    console.log("Firebase not initialized");
    return;
  }
  const users = await getDocs(collection(db, 'users'));
  const docs = await getDocs(collection(db, 'documents'));
  const logs = await getDocs(collection(db, 'logs'));
  console.log("=== FIRESTORE CURRENT COUNT ===");
  console.log("Users:", users.size);
  console.log("Documents:", docs.size);
  console.log("Logs:", logs.size);
}

verify().catch(console.error);
