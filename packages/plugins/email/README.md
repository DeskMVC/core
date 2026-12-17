# Email

SMTP sends email, IMAP reads mailboxes, and a message parser extracts headers and body text from a raw message. This package exposes a separate library for each job. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop workflow can import supplier emails or prepare order notifications. Parsing saved messages is useful even when you do not have a live mail account.

## Install

```sh
npm install @deskmvc/email
```

## Usage

The example uses a raw message with a subject header and a plain-text body. It makes no network request.

```ts
import { simpleParser } from "@deskmvc/email";

const message = await simpleParser("Subject: Inventory\r\n\r\nStock is ready.");
console.log(message.subject, message.text);
```

The output contains the parsed subject and body. Configure SMTP separately if your app sends messages.
