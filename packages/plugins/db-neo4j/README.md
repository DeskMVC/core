# Neo4j

Neo4j is a graph database. Nodes represent entities and relationships connect them. Queries use Cypher to describe the paths you want to find. The DeskMVC package makes these tools available to a main-process model.

## Why use it

Use a graph to explore questions such as which suppliers provide products stored at multiple locations. Traversing relationships is the core operation in that workflow.

## Install

```sh
npm install @deskmvc/db-neo4j
```

## Usage

Set `endpoint` to your Neo4j URI and supply credentials. Start with a constant query to check connectivity before querying your graph.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { neo4j } from "@deskmvc/db-neo4j";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function checkNeo4jConnection() {
  const password = await getSecret("neo4j-password");

  const driver = neo4j.driver(endpoint, neo4j.auth.basic(username, password));
  try {
    const result = await driver.executeQuery("RETURN 1 AS ok");
    console.log(result.records[0]?.get("ok").toNumber());
  } finally {
    await driver.close();
  }
}
```

Pass your Neo4j URI and credentials. The example prints 1 to confirm the server is reachable.
