import { Card, Grid, Heading, Stack, Stat, Timeline } from "@deskmvc/ui";
import type { listActivity } from "../../models/admin.ts";

export default function Dashboard({ members, active, admins, activity }: {
  members: number;
  active: number;
  admins: number;
  activity: ReturnType<typeof listActivity>;
}) {
  return (
    <Stack gap="lg">
      <Heading level={1}>Dashboard</Heading>
      <Grid columns={3}>
        <Card><Stat label="Members" value={members} /></Card>
        <Card><Stat label="Active members" value={active} /></Card>
        <Card><Stat label="Admins" value={admins} /></Card>
      </Grid>
      <Card title="Recent activity"><Timeline items={activity} /></Card>
    </Stack>
  );
}
