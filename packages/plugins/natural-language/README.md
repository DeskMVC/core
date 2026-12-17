# Natural Language Processing

Natural and Compromise analyze text with language rules and statistical methods. The example uses Compromise to identify noun phrases in English text. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A local notes app can extract candidate keywords without sending the full text to a service. Review the results when accuracy matters because automatic phrase boundaries depend on wording.

## Install

```sh
npm install @deskmvc/natural-language
```

## Usage

The input is an English sentence about a person packing a notebook.

```ts
import { nlp } from "@deskmvc/natural-language";

console.log(nlp("Taylor packed a notebook.").nouns().out("array"));
```

The output contains noun phrases detected by the English-language rules.
