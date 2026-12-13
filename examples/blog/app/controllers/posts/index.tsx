import { navigate } from "@deskmvc/mvc";
import { Button, ButtonGroup, Card, EmptyState, Markdown, Stack, Text } from "@deskmvc/ui";
import type { Post } from "../../models/posts.ts";
import { BlogPage } from "../../views/blog-page.tsx";

export default function Posts({ posts }: { posts: Post[] }) {
  return (
    <BlogPage title="Posts" actions={
      <ButtonGroup label="Blog">
        <Button size="sm" variant="quiet" onClick={() => navigate("/")}>Home</Button>
        <Button size="sm" variant="primary" onClick={() => navigate("/posts/create")}>New post</Button>
      </ButtonGroup>
    }>
      {posts.length ? (
        <Stack>
          {posts.map((post, index) => (
            <Card key={post.id}>
              <details open={index === 0}>
                <summary><Text as="span">{post.title}</Text></summary>
                <Stack padding="sm">
                  <Markdown source={post.markdown} />
                  <Button size="sm" variant="quiet" onClick={() => navigate(`/posts/edit?id=${post.id}`)}>Edit post</Button>
                </Stack>
              </details>
            </Card>
          ))}
        </Stack>
      ) : <EmptyState title="No posts yet." />}
      <Button variant="quiet" onClick={() => navigate("/archives")}>View more</Button>
    </BlogPage>
  );
}
