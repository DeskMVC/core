import { requestJson } from "@deskmvc/mvc";
import {
  Alert, ApplicationShell, Box, Button, Checkbox, Container, EmptyState, Form, Heading, IconButton,
  Input, List, ListItem, Row, Stack, Theme,
} from "@deskmvc/ui";
import { useState } from "react";
import type { Todo } from "../../models/todos.ts";

export default function TodoList({ todos: initialTodos }: { todos: Todo[] }) {
  const [todos, setTodos] = useState(initialTodos);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function update(path: string, body: object) {
    setBusy(true);
    setError("");
    try {
      const result = await requestJson<{ todos: Todo[] }>(path, body);
      setTodos(result.todos);
      return true;
    } catch {
      setError("Could not update tasks. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function add() {
    if (busy || !title.trim()) return;
    if (await update("/index/add", { title })) setTitle("");
  }

  return (
    <Theme>
      <ApplicationShell>
        <Container width="reading">
          <Stack gap="lg">
            <Heading level={1}>Tasks</Heading>
            <Form label="Add task" onSubmit={add}>
              <Row align="center">
                <Box grow>
                  <Input aria-label="New task" placeholder="New task" value={title}
                    onChange={event => setTitle(event.target.value)} readOnly={busy} />
                </Box>
                <Button type="submit" variant="primary" disabled={busy || !title.trim()}>Add</Button>
              </Row>
            </Form>
            {error && <Alert tone="danger">{error}</Alert>}
            {todos.length === 0 ? <EmptyState title="No tasks yet." /> : (
              <List>
                {todos.map(todo => (
                  <ListItem key={todo.id} end={
                    <IconButton icon="trash" label={`Delete ${todo.title}`} disabled={busy}
                      onClick={() => void update("/index/delete", { id: todo.id })} />
                  }>
                    <Checkbox label={todo.title} checked={todo.completed} disabled={busy}
                      onChange={completed => void update("/index/complete", { id: todo.id, completed })} />
                  </ListItem>
                ))}
              </List>
            )}
          </Stack>
        </Container>
      </ApplicationShell>
    </Theme>
  );
}
