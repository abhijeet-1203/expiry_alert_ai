/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  doc, 
  getDocs, 
  setDoc, 
  writeBatch 
} from 'firebase/firestore';
import { DatabaseSchema, DocumentRecord, User, ActivityLog, SystemNotification } from './src/types';

let firestoreDb: any = null;
let isFirebaseInitialized = false;

// Initialize Firebase Firestore from config
export function initializeServerFirebase() {
  if (isFirebaseInitialized) return firestoreDb;

  try {
    const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) {
      console.warn('[Firebase] Config file firebase-applet-config.json not found. Firestore sync disabled.');
      return null;
    }

    const raw = fs.readFileSync(configPath, 'utf8');
    const config = JSON.parse(raw);

    const firebaseConfig = {
      apiKey: config.apiKey,
      authDomain: config.authDomain,
      projectId: config.projectId,
      storageBucket: config.storageBucket,
      messagingSenderId: config.messagingSenderId,
      appId: config.appId
    };

    const app = initializeApp(firebaseConfig);
    
    // Initialize Firestore with custom database ID if provided
    if (config.firestoreDatabaseId) {
      firestoreDb = getFirestore(app, config.firestoreDatabaseId);
      console.log(`[Firebase] Initialized with custom database ID: ${config.firestoreDatabaseId}`);
    } else {
      firestoreDb = getFirestore(app);
      console.log('[Firebase] Initialized with default database');
    }

    isFirebaseInitialized = true;
    return firestoreDb;
  } catch (error) {
    console.error('[Firebase] Failed to initialize Firebase:', error);
    return null;
  }
}

/**
 * Synchronizes local database cache with Firestore.
 * - If Firestore has records, it populates the local cache with them.
 * - If Firestore is empty, it populates Firestore with the local cached seed data.
 */
export async function syncWithFirestore(localDb: DatabaseSchema): Promise<DatabaseSchema> {
  const db = initializeServerFirebase();
  if (!db) {
    console.log('[Firebase] Skipping sync: Firebase not initialized.');
    return localDb;
  }

  try {
    console.log('[Firebase] Syncing collections with Firestore...');

    // 1. Fetch Users
    const usersCol = collection(db, 'users');
    const usersSnapshot = await getDocs(usersCol);
    const firestoreUsers: User[] = [];
    usersSnapshot.forEach(doc => {
      firestoreUsers.push(doc.data() as User);
    });

    // 2. Fetch Documents
    const docsCol = collection(db, 'documents');
    const docsSnapshot = await getDocs(docsCol);
    const firestoreDocs: DocumentRecord[] = [];
    docsSnapshot.forEach(doc => {
      firestoreDocs.push(doc.data() as DocumentRecord);
    });

    // 3. Fetch Logs
    const logsCol = collection(db, 'logs');
    const logsSnapshot = await getDocs(logsCol);
    const firestoreLogs: ActivityLog[] = [];
    logsSnapshot.forEach(doc => {
      firestoreLogs.push(doc.data() as ActivityLog);
    });

    // 4. Fetch Notifications
    const notifsCol = collection(db, 'notifications');
    const notifsSnapshot = await getDocs(notifsCol);
    const firestoreNotifs: SystemNotification[] = [];
    notifsSnapshot.forEach(doc => {
      firestoreNotifs.push(doc.data() as SystemNotification);
    });

    // If Firestore has documents, merge them with local database as the source of truth
    if (firestoreDocs.length > 0 || firestoreUsers.length > 0) {
      console.log(`[Firebase] Syncing database state with Firestore. Found ${firestoreDocs.length} documents, ${firestoreUsers.length} users in Firestore.`);
      
      // 1. Merge Users
      const mergedUsersMap = new Map<string, User>();
      localDb.users.forEach(u => mergedUsersMap.set(u.id, u));
      firestoreUsers.forEach(u => mergedUsersMap.set(u.id, u));
      localDb.users = Array.from(mergedUsersMap.values());

      // 2. Merge Documents (Keep local-only documents, let Firestore override if matching and newer/same)
      const mergedDocsMap = new Map<string, DocumentRecord>();
      localDb.documents.forEach(d => mergedDocsMap.set(d.id, d));
      firestoreDocs.forEach(d => {
        const localDoc = mergedDocsMap.get(d.id);
        if (!localDoc) {
          mergedDocsMap.set(d.id, d);
        } else {
          // Compare lastUpdatedDate
          const localTime = localDoc.lastUpdatedDate ? new Date(localDoc.lastUpdatedDate).getTime() : 0;
          const fireTime = d.lastUpdatedDate ? new Date(d.lastUpdatedDate).getTime() : 0;
          if (fireTime >= localTime) {
            mergedDocsMap.set(d.id, d);
          }
        }
      });
      localDb.documents = Array.from(mergedDocsMap.values());

      // 3. Merge Logs
      const mergedLogsMap = new Map<string, ActivityLog>();
      localDb.logs.forEach(l => mergedLogsMap.set(l.id, l));
      firestoreLogs.forEach(l => mergedLogsMap.set(l.id, l));
      localDb.logs = Array.from(mergedLogsMap.values())
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, 200); // limit to last 200 logs

      // 4. Merge Notifications
      const mergedNotifsMap = new Map<string, SystemNotification>();
      localDb.notifications.forEach(n => mergedNotifsMap.set(n.id, n));
      firestoreNotifs.forEach(n => mergedNotifsMap.set(n.id, n));
      localDb.notifications = Array.from(mergedNotifsMap.values())
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      // Also trigger a full sync to Firestore in background to upload any local additions that weren't in Firestore
      syncAllToFirestore(localDb).catch(err => {
        console.error('[Firebase] Full synchronization after merging failed:', err);
      });

      return localDb;
    } else {
      // Firestore is empty! Seed Firestore with the current local database state
      console.log('[Firebase] Firestore is empty. Seeding local state to Firestore...');
      
      // Upload Users
      for (const user of localDb.users) {
        await setDoc(doc(db, 'users', user.id), user);
      }
      
      // Upload Documents
      for (const d of localDb.documents) {
        await setDoc(doc(db, 'documents', d.id), d);
      }

      // Upload Logs (up to last 50 to avoid hitting limits during seed)
      const logsToSeed = localDb.logs.slice(0, 50);
      for (const log of logsToSeed) {
        await setDoc(doc(db, 'logs', log.id), log);
      }

      // Upload Notifications
      for (const notif of localDb.notifications) {
        await setDoc(doc(db, 'notifications', notif.id), notif);
      }

      console.log('[Firebase] Seeding to Firestore completed successfully.');
      return localDb;
    }
  } catch (error) {
    console.error('[Firebase] Error during Firestore sync:', error);
    return localDb;
  }
}

/**
 * Asynchronously save or update a single document in Firestore
 */
export async function saveDocumentToFirestore(document: DocumentRecord) {
  const db = initializeServerFirebase();
  if (!db) return;
  try {
    await setDoc(doc(db, 'documents', document.id), document);
    console.log(`[Firebase] Document ${document.id} saved to Firestore.`);
  } catch (error) {
    console.error(`[Firebase] Error saving document ${document.id}:`, error);
  }
}

/**
 * Asynchronously save or update a single user in Firestore
 */
export async function saveUserToFirestore(user: User) {
  const db = initializeServerFirebase();
  if (!db) return;
  try {
    await setDoc(doc(db, 'users', user.id), user);
    console.log(`[Firebase] User ${user.id} saved to Firestore.`);
  } catch (error) {
    console.error(`[Firebase] Error saving user ${user.id}:`, error);
  }
}

/**
 * Asynchronously save or update a single log in Firestore
 */
export async function saveLogToFirestore(log: ActivityLog) {
  const db = initializeServerFirebase();
  if (!db) return;
  try {
    await setDoc(doc(db, 'logs', log.id), log);
    console.log(`[Firebase] Activity log ${log.id} saved to Firestore.`);
  } catch (error) {
    console.error(`[Firebase] Error saving log ${log.id}:`, error);
  }
}

/**
 * Asynchronously save or update a single notification in Firestore
 */
export async function saveNotificationToFirestore(notif: SystemNotification) {
  const db = initializeServerFirebase();
  if (!db) return;
  try {
    await setDoc(doc(db, 'notifications', notif.id), notif);
    console.log(`[Firebase] Notification ${notif.id} saved to Firestore.`);
  } catch (error) {
    console.error(`[Firebase] Error saving notification ${notif.id}:`, error);
  }
}

/**
 * Perform a full background sync of the entire database to Firestore
 */
export async function syncAllToFirestore(localDb: DatabaseSchema): Promise<void> {
  const db = initializeServerFirebase();
  if (!db) return;
  try {
    console.log('[Firebase] Running background full sync to Firestore...');
    // Sync Users
    for (const u of localDb.users) {
      await setDoc(doc(db, 'users', u.id), u);
    }
    // Sync Documents
    for (const d of localDb.documents) {
      await setDoc(doc(db, 'documents', d.id), d);
    }
    // Sync Notifications
    for (const n of localDb.notifications) {
      await setDoc(doc(db, 'notifications', n.id), n);
    }
    // Sync Logs (limit to last 100 logs for efficiency)
    const logsToSync = localDb.logs.slice(0, 100);
    for (const l of logsToSync) {
      await setDoc(doc(db, 'logs', l.id), l);
    }
    console.log('[Firebase] Background full sync completed successfully.');
  } catch (error) {
    console.error('[Firebase] Background full sync failed:', error);
  }
}
