# JSON Web Tokens

A JSON Web Token carries claims, such as who issued it and whom it is intended for. A signature lets the recipient check that the token came from its issuer and was not changed. The DeskMVC package makes these tools available to a main-process model.

## Why use it

An app that receives access or identity tokens needs to verify them before trusting an account identifier. Checking the issuer and audience helps distinguish tokens intended for other clients.

## Install

```sh
npm install @deskmvc/jwt
```

## Usage

Pass a signed `token` and its trusted `verificationKey`. Replace the sample issuer and audience with the values configured for your app.

```ts
import { jwtVerify } from "@deskmvc/jwt";

const { payload } = await jwtVerify(token, verificationKey, {
  issuer: "https://issuer.example",
  audience: "inventory",
});
console.log(payload.sub);
```

Pass a token and trusted verification key. Verification rejects invalid signatures or mismatched claims before returning the subject.
