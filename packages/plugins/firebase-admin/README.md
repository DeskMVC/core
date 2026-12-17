# Firebase Admin

Firebase provides managed backend services, including Authentication, Cloud Firestore, and Realtime Database. The Admin SDK gives a trusted Node.js process privileged access to those services, for example to manage users or read and write backend data. Use this plugin in a backend or an Electron main process you control. Keep service credentials out of the renderer and distributed apps.

## Why use it

A trusted tool can use a service account for actions such as inspecting privileged records or managing users. Keep privileged operations in an environment you control. For general desktop distribution, the Firebase client SDK lets individual users access data under your project's rules.

[Firebase Admin SDK documentation](https://firebase.google.com/docs/admin/setup)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/firebase-admin
```

## Usage

In a trusted desktop app, call `getSecret` from a controller action or its model. On first use, enter the service account’s `private_key` from its JSON file, keeping the literal `\n` sequences and omitting the surrounding quotes. DeskMVC saves it in the system keychain.

```ts
import { cert, connect } from "@deskmvc/firebase-admin";
import { getSecret } from "@deskmvc/mvc/secrets";

const privateKey = (await getSecret("firebase-private-key")).replaceAll("\\n", "\n");
const firebase = connect({
  credential: cert({
    projectId: "your-project-id",
    clientEmail: "your-service-account@your-project-id.iam.gserviceaccount.com",
    privateKey,
  }),
});
try {
  const snapshot = await firebase.firestore.collection("notes").limit(5).get();
  console.log(snapshot.docs.map(doc => ({ id: doc.id, data: doc.data() })));
} finally {
  await firebase.close();
}
```

The example prints up to five note IDs and their stored fields. It expects a Firestore project with a `notes` collection and a service account with permission to read it.

The connection also exposes `auth` and `realtimeDatabase`. Supply the Firebase `databaseURL` when using Realtime Database.

On a backend with Application Default Credentials configured, use `connect({ credential: applicationDefault() })`. For a distributed desktop app, use the Firebase client SDK for end-user sign-in.
