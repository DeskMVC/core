import { navigate } from "@deskmvc/mvc";
import { Button, EmptyState, List, ListItem } from "@deskmvc/ui";
import type { Post } from "../../models/posts.ts";
import { BlogPage } from "../../views/blog-page.tsx";

export default function Archives({ posts }: { posts: Pick<Post, "id" | "title">[] }) {
  return (
    <BlogPage title="Archives" actions={<Button size="sm" variant="quiet" onClick={() => navigate("/")}>Home</Button>}>
      {posts.length ? (
        <List>{posts.map(post => <ListItem key={post.id}>{post.title}</ListItem>)}</List>
      ) : <EmptyState title="No posts yet." />}
    </BlogPage>
  );
}
