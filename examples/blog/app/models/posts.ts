import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { createWorkspace } from "@deskmvc/workspace";
import { resolveWorkspaceRoot } from "@deskmvc/workspace/settings";

export type Post = { id: string; title: string; markdown: string };
type Workspace = Awaited<ReturnType<typeof createWorkspace>>;

const postId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const projectRoot = fileURLToPath(new URL("../../", import.meta.url));
let pending = Promise.resolve();

async function openPosts() {
  const workspace = await createWorkspace(resolveWorkspaceRoot(projectRoot));
  await workspace.mkdir("posts", { recursive: true });
  return workspace;
}

function change<T>(operation: () => Promise<T>) {
  const result = pending.then(operation);
  pending = result.then(() => {}, () => {});
  return result;
}

async function readPost(workspace: Workspace, id: string) {
  try {
    const file = `posts/${id}.md`;
    const source = await workspace.readText(file);
    const { mtimeMs } = await workspace.stat(file);
    const [heading, markdown = ""] = source.split(/\r?\n\r?\n(.*)/s, 2);
    return { post: { id, title: heading.replace(/^# /, ""), markdown }, mtimeMs };
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return;
    throw error;
  }
}

export async function listPosts() {
  const workspace = await openPosts();
  const posts: { post: Post; mtimeMs: number }[] = [];
  for (const file of await workspace.glob("posts/*.md")) {
    const id = file.slice("posts/".length, -".md".length);
    if (!postId.test(id)) continue;
    const post = await readPost(workspace, id);
    if (post) posts.push(post);
  }
  return posts
    .sort((a, b) => b.mtimeMs - a.mtimeMs || a.post.id.localeCompare(b.post.id))
    .map(({ post }) => post);
}

export async function getPost(id: string | undefined) {
  if (!id || !postId.test(id)) return;
  return (await readPost(await openPosts(), id))?.post;
}

export function savePost(id: string | undefined, body: unknown) {
  if (id !== undefined && !postId.test(id)) throw new Error("Invalid post ID.");
  if (!body || typeof body !== "object" || !("title" in body) || !("markdown" in body) ||
      typeof body.title !== "string" || typeof body.markdown !== "string") {
    throw new Error("Expected a title and post body.");
  }

  const title = body.title.trim();
  if (!title || /[\r\n]/.test(title)) throw new Error("Enter a single-line title.");
  const post = { id: id ?? randomUUID(), title, markdown: body.markdown };
  return change(async () => {
    const workspace = await openPosts();
    if (id && !await readPost(workspace, id)) throw new Error("Post not found.");

    const temporary = `posts/.${randomUUID()}.tmp`;
    try {
      await workspace.writeFile(temporary, `# ${post.title}\n\n${post.markdown}`);
      await workspace.rename(temporary, `posts/${post.id}.md`);
    } finally {
      await workspace.rm(temporary, { force: true });
    }
    return post;
  });
}

export function deletePost(id: string | undefined) {
  if (!id || !postId.test(id)) throw new Error("Invalid post ID.");
  return change(async () => {
    await (await openPosts()).rm(`posts/${id}.md`, { force: true });
  });
}
