# Cryptography

Node's crypto module supplies primitives such as hashing, encrypted streams, key derivation, and signature verification. A hash summarizes bytes into a fixed-size digest. The DeskMVC package makes these tools available to a main-process model.

## Why use it

An import workflow can hash a file to detect a duplicate or compare it against an expected digest. Password storage and encryption have different requirements from simple file hashing.

## Install

```sh
npm install @deskmvc/cryptography
```

## Usage

The example hashes the fixed string `hello` with SHA-256. The same bytes always give the same digest.

```ts
import { createHash } from "@deskmvc/cryptography";

console.log(createHash("sha256").update("hello").digest("hex"));
```

The result is the 64-character SHA-256 digest of hello. A digest is useful for checking whether two inputs match.
