# MongoDB

MongoDB is a document database that stores BSON documents in collections. Documents can contain nested objects and arrays, and you can query fields within them. This plugin returns a connected MongoDB client for use in the DeskMVC main process.

[MongoDB documentation](https://www.mongodb.com/docs/)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/db-mongodb
```

## Use

Call `getSecret` from a desktop controller action or its model. On first use, enter a MongoDB connection URI in the masked prompt, including credentials if required. DeskMVC saves it in the system keychain.

```ts
import { connect } from "@deskmvc/db-mongodb";
import { getSecret } from "@deskmvc/mvc/secrets";

const client = await connect(await getSecret("mongodb-uri"));
try {
  const notes = await client.db("my_app").collection("notes").find({}).limit(10).toArray();
  console.log(notes);
} finally {
  await client.close();
}
```

Replace `my_app` and `notes` with your database and collection names. Reuse the client across operations and close it when the app shuts down.
