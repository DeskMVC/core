import { randomUUID } from "node:crypto";
import { deleteApp, initializeApp, type AppOptions } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getDatabase } from "firebase-admin/database";
import { getFirestore } from "firebase-admin/firestore";

export { applicationDefault, cert } from "firebase-admin/app";

/** Initialize a Firebase Admin app in a trusted Node.js process. */
export function connect(options?: AppOptions) {
  const app = initializeApp(options, `deskmvc-${randomUUID()}`);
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
