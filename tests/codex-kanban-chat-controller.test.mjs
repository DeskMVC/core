import assert from "node:assert/strict";
import test from "node:test";
import { dispatch } from "../packages/mvc/src/dispatch.ts";

test("Kanban controllers expose chat and issue evidence JSON routes", async t => {
  const managerUrl = new URL("../examples/codex-kanban/app/models/projects.ts", import.meta.url);
  const payload = { messages: [], activity: [], sequence: 0, busy: false, version: 0 };
  const calls = [];
  const projectIds = [];
  t.mock.module(managerUrl, { exports: { Projects: {
    getManager: async id => {
      projectIds.push(id);
      return ({
      chatState() {
        calls.push(["state"]);
        return payload;
      },
      issueThread(id) {
        calls.push(["thread", id]);
        return { title: "Sample issue", messages: [] };
      },
      sendChat(message) {
        calls.push(["send", message]);
        return payload;
      },
      answerChat(issueId, questionId, answer) {
        calls.push(["answer", issueId, questionId, answer]);
        return payload;
      },
      readScreenshot(issueId, screenshotId) {
        calls.push(["screenshot", issueId, screenshotId]);
        return { image: "data:image/png;base64,AA==", text: "Rendered text", html: "<h1>Rendered text</h1>" };
      },
      });
    },
  } } });
  const { default: ChatController } = await import("../examples/codex-kanban/app/controllers/api/chat/chat.controller.ts");
  const { default: TestingController } = await import("../examples/codex-kanban/app/controllers/testing/testing.controller.ts");
  const controllers = { "api/chat": ChatController, testing: TestingController };
  const replies = [];
  const send = reply => replies.push(reply);
  assert.equal(await dispatch(controllers, "/api/chat/state?project=my-calendar", undefined, send), true);
  assert.equal(await dispatch(controllers, "/api/chat/send?project=my-calendar", { message: "Which card is next?" }, send), true);
  assert.equal(await dispatch(controllers, "/api/chat/answer?project=my-calendar", {
    issueId: "KB-1", questionId: "question-id", answer: "Keep it visible",
  }, send), true);
  assert.equal(await dispatch(controllers, "/api/chat/thread?id=KB-1&project=my-calendar", undefined, send), true);
  assert.equal(await dispatch(controllers, "/testing/screenshot?issueId=KB-1&id=capture-id&project=my-calendar", undefined, send), true);
  assert.deepEqual(projectIds, Array(5).fill("my-calendar"));
  assert.deepEqual(calls, [
    ["state"],
    ["send", "Which card is next?"],
    ["answer", "KB-1", "question-id", "Keep it visible"],
    ["thread", "KB-1"],
    ["screenshot", "KB-1", "capture-id"],
  ]);
  assert.deepEqual(replies.slice(0, 3), Array.from({ length: 3 }, () => ({ kind: "json", data: payload })));
  assert.deepEqual(replies[3], { kind: "json", data: { title: "Sample issue", messages: [] } });
  assert.deepEqual(replies[4], { kind: "json", data: { image: "data:image/png;base64,AA==", text: "Rendered text", html: "<h1>Rendered text</h1>" } });
});
