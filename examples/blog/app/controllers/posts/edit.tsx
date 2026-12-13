import { navigate } from "@deskmvc/mvc";
import { Button } from "@deskmvc/ui";
import type { Post } from "../../models/posts.ts";
import { BlogPage } from "../../views/blog-page.tsx";
import { PostForm } from "../../views/post-form.tsx";

export default function EditPost({ post }: { post?: Post }) {
  if (post) return <PostForm post={post} />;
  return (
    <BlogPage title="Post not found">
      <Button onClick={() => navigate("/posts")}>Back to posts</Button>
    </BlogPage>
  );
}
