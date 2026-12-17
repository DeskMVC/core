# Statistics

Simple Statistics calculates measures such as the mean, median, and spread of a list of numbers. The mean uses every value, while the median is the midpoint after sorting. The DeskMVC package makes these tools available to a main-process model.

## Why use it

For a job-history screen, compare typical and average runtimes before deciding whether processing is getting slower. A single unusually slow job can raise the average without changing what most users experience.

## Install

```sh
npm install @deskmvc/statistics
```

## Usage

Record elapsed time in a consistent unit, such as seconds. The array below contains three ordinary jobs and one slow job.

```ts
import { mean, median } from "@deskmvc/statistics";

const times = [4, 5, 6, 30];
console.log(mean(times), median(times));
```

The output is 11.25 and 5.5. The median shows a typical duration when one unusually long sample skews the mean.
