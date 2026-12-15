import { deleteApp, initializeApp, type FirebaseOptions } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getFirestore } from "firebase/firestore";

export * as auth from "firebase/auth";
export * as realtimeDatabase from "firebase/database";
export * as firestore from "firebase/firestore";

/** Initialize a Firebase client app with services loaded on demand. */
export function connect(options: FirebaseOptions) {
  const app = initializeApp(options, `deskmvc-${globalThis.crypto.randomUUID()}`);
  return {
    app,
    get auth() {
      return getAuth(app);
    },
    get firestore() {
      return getFirestore(app);
    },
    get realtimeDatabase() {
      return getDatabase(app);
    },
    close() {
      return deleteApp(app);
    },
  };
}
