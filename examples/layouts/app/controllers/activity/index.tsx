import { Card, Heading, Stack, Timeline } from "@deskmvc/ui";
import type { listActivity } from "../../models/admin.ts";

export default function Activity({ activity }: { activity: ReturnType<typeof listActivity> }) {
  return (
    <Stack gap="lg">
      <Heading level={1}>Activity</Heading>
      <Card><Timeline items={activity} /></Card>
    </Stack>
  );
}
