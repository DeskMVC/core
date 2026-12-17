# JSON Schema

JSON Schema describes what data should look like, including required fields, value types, and formats such as email addresses. Ajv compiles a schema into a validator function. The DeskMVC package makes these tools available to a main-process model.

## Why use it

Validate imported records before saving them or displaying them in a form. When a value fails validation, the app can ask the user to correct the source record.

## Install

```sh
npm install @deskmvc/json-schema
```

## Usage

The example compiles one email rule and applies it to a valid and invalid string.

```ts
import { createValidator } from "@deskmvc/json-schema";

const isEmail = createValidator().compile({ type: "string", format: "email" });
console.log(isEmail("user@example.com"), isEmail("invalid"));
```

The checks return true and false. Reuse compiled validators when validating many records against the same schema.
