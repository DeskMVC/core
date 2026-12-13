export type Member = {
  id: string;
  name: string;
  role: "Admin" | "Editor" | "Viewer";
  active: boolean;
};

const members: Member[] = [
  { id: "arden", name: "Arden Rivera", role: "Admin", active: true },
  { id: "sam", name: "Sam Okafor", role: "Editor", active: true },
  { id: "robin", name: "Robin Chen", role: "Editor", active: true },
  { id: "lee", name: "Lee Martin", role: "Viewer", active: false },
];

const activity = [
  { time: "10:42", title: "Sam Okafor updated the release checklist", description: "Workspace documents" },
  { time: "10:15", title: "Robin Chen joined the workspace", description: "Member access" },
  { time: "09:58", title: "Arden Rivera reviewed team permissions", description: "Administrative activity" },
];

export function listMembers() {
  return members;
}

export function listActivity() {
  return activity;
}
