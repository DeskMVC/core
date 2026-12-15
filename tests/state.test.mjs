import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createState } from "../packages/state/src/index.ts";

test("state scopes expose independent platform and action data", (t) => {
  const state = createState();
  const notify = t.mock.fn();
  const first = state.createScope({ count: 1 }, notify);
  const second = state.createScope({ count: 10 }, assert.fail);

  function View() {
    return createElement("p", null, state.usePlatform().count, " ", state.useAction().label);
  }
  const render = scope => renderToStaticMarkup(scope.provide(createElement(View)));

  first.setAction({ label: "First" });
  second.setAction({ label: "Second" });
  first.platform.update(previous => {
    assert.deepEqual(previous, { count: 1 });
    return { count: previous.count + 1 };
  });
  assert.deepEqual(first.platform.get(), { count: 2 });
  assert.equal(notify.mock.callCount(), 1);
  assert.equal(render(first), "<p>2 First</p>");
  assert.equal(render(second), "<p>10 Second</p>");

  first.setAction({ label: "Next" });
  assert.equal(render(first), "<p>2 Next</p>");
  assert.equal(notify.mock.callCount(), 1);
  first.setAction(undefined);
  assert.throws(() => render(first), /requires an active action view/);

  first.setAction({ label: "Temporary" });
  first.dispose();
  first.platform.update(assert.fail);
  assert.throws(() => render(first), /requires an active action view/);
  assert.deepEqual(first.platform.get(), { count: 2 });
  assert.equal(notify.mock.callCount(), 1);
});

test("state hooks report missing providers", () => {
  const state = createState();
  assert.throws(() => renderToStaticMarkup(createElement(state.usePlatform)), /mounted state scope/);
  assert.throws(() => renderToStaticMarkup(createElement(state.useAction)), /active action view/);
});
