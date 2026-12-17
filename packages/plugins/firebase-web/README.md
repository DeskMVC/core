# Firebase Web

Firebase provides managed services for sign-in and shared app data. Use the Firebase Web SDK in a DeskMVC renderer to sign users in with Firebase Authentication or work with Cloud Firestore and Realtime Database under your project's Security Rules.

## Why use it

A team notes app can show the same authorized records across devices and use Firebase Authentication for sign-in. Security Rules on the Firebase project determine what a signed-in user can read or write.

[Firebase Web SDK documentation](https://firebase.google.com/docs/web/setup)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/firebase-web
```

## Usage

Use the DeskMVC secrets manager from a main-process controller action for private credentials. Use the public web configuration in the renderer.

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

Call `listNotes()` after sign-in if your Security Rules require it. It returns up to five note records and their document IDs for the renderer to display.

Initialize once and reuse the connection across views. Call `await firebase.close()` when disposing it. If your rules require authentication, sign in before reading Firestore. Supply `databaseURL` in the client config for Realtime Database.

## Keychain-backed sign-in

If your app intentionally remembers an account password, call this from a desktop controller action or its model. Initialize the Firebase connection in the main process for this flow and use the same connection for authenticated requests. The Firebase web app configuration remains public client configuration.

```ts
import { auth } from "@deskmvc/firebase-web";
import { getSecret } from "@deskmvc/mvc/secrets";

await auth.signInWithEmailAndPassword(
  firebase.auth,
  email,
  await getSecret(`firebase-password:${email}`),
);
```
