# Test Data

Faker creates fictional names, addresses, and other sample values. Its locale changes the pool of values, while a seed makes a sequence repeatable for the same library version. The DeskMVC package makes these tools available to a main-process model.

## Why use it

Create repeatable demo records for a customer list or exercise a form with different values without copying production data.

## Install

```sh
npm install @deskmvc/test-data
```

## Usage

Use a local Faker instance with the English locale data and a fixed seed.

```ts
import { Faker, en } from "@deskmvc/test-data";

const faker = new Faker({ locale: [en] });
faker.seed(21);
console.log(faker.person.fullName());
```

The generated name is synthetic. The same seed reproduces it with the same Faker version.
