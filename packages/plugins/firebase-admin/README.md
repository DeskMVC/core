# Firebase Admin

Firebase provides managed backend services, including Authentication, Cloud Firestore, and Realtime Database. The Admin SDK gives a trusted Node.js process privileged access to those services, for example to manage users or read and write backend data. Use this plugin in a backend or an Electron main process you control. Keep service credentials out of the renderer and distributed apps.

[Firebase Admin SDK documentation](https://firebase.google.com/docs/admin/setup)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/firebase-admin
```

## Use

Configure Application Default Credentials in the environment running the code and set `FIREBASE_PROJECT_ID` to the target project.

```ts
import { applicationDefault, connect } from "@deskmvc/firebase-admin";

const projectId = process.env.FIREBASE_PROJECT_ID;
if (!projectId) throw new Error("Set FIREBASE_PROJECT_ID.");

const firebase = connect({ credential: applicationDefault(), projectId });
try {
  const snapshot = await firebase.firestore.collection("notes").limit(5).get();
  console.log(snapshot.docs.map(doc => ({ id: doc.id, data: doc.data() })));
} finally {
  await firebase.close();
}
```

The connection also exposes `auth` and `realtimeDatabase`. Supply the Firebase `databaseURL` when using Realtime Database.
