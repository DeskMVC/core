import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

/** The initial tasks for the bundled Task List example. */
const starterTasks = [
  { id: "readme", title: "Read the project README" },
  { id: "backlog", title: "Pick a task from the Kanban backlog" },
];

/** The sample Task List application view, containing the task entry form and list. */
function TaskList() {
  const [tasks, setTasks] = useState(starterTasks);
  const [draft, setDraft] = useState("");

  /** Adds the entered task to the list. */
  function addTask(event) {
    event.preventDefault();
    const title = draft.trim();
    if (!title) return;
    const task = { id: crypto.randomUUID(), title };
    setTasks(current => [...current, task]);
    setDraft("");
  }

  return (
    <main>
      <h1>Task List</h1>
      <form onSubmit={addTask}>
        <label htmlFor="task">New task</label>
        <div className="entry">
          <input id="task" value={draft} onChange={event => setDraft(event.target.value)} />
          <button disabled={!draft.trim()}>Add task</button>
        </div>
      </form>
      <ul aria-label="Tasks">
        {tasks.map(task => <li key={task.id}>{task.title}</li>)}
      </ul>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<TaskList />);
