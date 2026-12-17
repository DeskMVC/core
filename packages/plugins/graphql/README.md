# GraphQL

GraphQL lets a client name the fields it needs in a query. This package provides a request client, document utilities, and a subscription client for servers that support it. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A view of customer records can load only the fields it displays and request more details when a user opens a record. Subscriptions can support live updates when the server offers them.

## Install

```sh
npm install @deskmvc/graphql
```

## Usage

Set `endpoint` to a working GraphQL service URL. The example asks for the root type name, which avoids depending on a particular schema.

```ts
import { GraphQLClient, gql } from "@deskmvc/graphql";

const client = new GraphQLClient(endpoint);
const result = await client.request(gql`
  {
    __typename
  }
`);
console.log(result);
```

Pass the service's GraphQL endpoint. The response contains the root query type; replace the query with fields from the server schema.
