# Firebase Web

Firebase provides managed services for sign-in and shared app data. Use the Firebase Web SDK in a DeskMVC renderer to sign users in with Firebase Authentication or work with Cloud Firestore and Realtime Database under your project's Security Rules.

[Firebase Web SDK documentation](https://firebase.google.com/docs/web/setup)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/firebase-web
```

## Use

Copy the web app configuration from your Firebase project. Use the public client configuration here and enforce access through Firebase Authentication and Security Rules.

```ts
import { connect, firestore } from "@deskmvc/firebase-web";

const firebase = connect({
  apiKey: "your-web-api-key",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project",
  appId: "your-web-app-id",
});

export async function listNotes() {
  const notes = firestore.collection(firebase.firestore, "notes");
  const snapshot = await firestore.getDocs(firestore.query(notes, firestore.limit(5)));
  return snapshot.docs.map(doc => ({ id: doc.id, data: doc.data() }));
}
```

Initialize once and reuse the connection across views. Call `await firebase.close()` when disposing it. If your rules require authentication, sign in before reading Firestore. Supply `databaseURL` in the client config for Realtime Database.
