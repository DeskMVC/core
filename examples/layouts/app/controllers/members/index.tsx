import { useState } from "react";
import { Badge, DataGrid, Heading, SearchInput, Stack, type TableColumn } from "@deskmvc/ui";
import type { Member } from "../../models/admin.ts";

const columns: TableColumn<Member>[] = [
  { id: "name", label: "Name", cell: member => member.name, sortValue: member => member.name },
  { id: "role", label: "Role", cell: member => member.role, sortValue: member => member.role },
  { id: "status", label: "Status", cell: member => <Badge tone={member.active ? "success" : "muted"}>
    {member.active ? "Active" : "Invited"}
  </Badge> },
];

export default function Members({ members }: { members: Member[] }) {
  const [filter, setFilter] = useState("");
  const term = filter.trim().toLowerCase();
  const rows = members.filter(member => `${member.name} ${member.role}`.toLowerCase().includes(term));

  return (
    <Stack gap="lg">
      <Heading level={1}>Members</Heading>
      <SearchInput aria-label="Filter members" placeholder="Filter by name or role" value={filter}
        onChange={event => setFilter(event.target.value)} />
      <DataGrid label="Members" rows={rows} columns={columns} rowKey={member => member.id} />
    </Stack>
  );
}
