import { navigate, requestJson } from "@deskmvc/mvc";
import { Alert, Button, FieldGroup, Form, FormField, Input, Row, Textarea } from "@deskmvc/ui";
import { useState } from "react";
import { BlogPage } from "./blog-page.tsx";
import type { Post } from "../models/posts.ts";

export function PostForm({ post }: { post?: Post }) {
  const [title, setTitle] = useState(post?.title ?? "");
  const [markdown, setMarkdown] = useState(post?.markdown ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(path: string, body?: object) {
    setBusy(true);
    setError("");
    try {
      await requestJson(path, body);
      navigate("/posts");
    } catch {
      setError("Could not update the post. Try again.");
      setBusy(false);
    }
  }

  function save() {
    if (busy || !title.trim()) return;
    const path = post ? `/posts/edit?id=${post.id}` : "/posts/create";
    void submit(path, { title, markdown });
  }

  return (
    <BlogPage title={post ? "Edit post" : "New post"} actions={
      <Button size="sm" variant="quiet" disabled={busy} onClick={() => navigate("/posts")}>Back to posts</Button>
    }>
      <Form onSubmit={save}>
        <FieldGroup disabled={busy}>
          <FormField label="Title">
            <Input value={title} onChange={event => setTitle(event.target.value)} required />
          </FormField>
          <FormField label="Markdown">
            <Textarea rows={12} value={markdown} onChange={event => setMarkdown(event.target.value)} />
          </FormField>
          <Row>
            <Button type="submit" variant="primary" loading={busy} disabled={!title.trim()}>Save</Button>
            {post && (
              <Button variant="danger" onClick={() => void submit(`/posts/delete?id=${post.id}`)}>Delete</Button>
            )}
          </Row>
        </FieldGroup>
        {error && <Alert tone="danger">{error}</Alert>}
      </Form>
    </BlogPage>
  );
}
