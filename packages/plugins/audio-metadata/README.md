# Audio Metadata

Music Metadata reads information embedded in audio files, including tags and technical properties. Common tags include title and artist, while duration comes from the file format. The DeskMVC package makes these tools available to a main-process model.

## Why use it

Build a library view from a folder of tracks without asking the user to enter each title manually. Some files lack tags, so a view can fall back to the filename.

## Install

```sh
npm install @deskmvc/audio-metadata
```

## Usage

Set `audioPath` to an existing supported audio file. A tagged track is easiest to verify.

```ts
import { parseFile } from "@deskmvc/audio-metadata";

const { common, format } = await parseFile(audioPath);
console.log(common.title, format.duration);
```

Pass a path to a supported audio file. The output includes its title and duration when available.
