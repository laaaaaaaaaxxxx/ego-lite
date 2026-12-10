import test from "node:test";
import assert from "node:assert/strict";

import { focusedSelection } from "../dist/src/helpers.js";

const SELECTION = {
  text: "quoted",
  title: "Page",
  url: "https://example.com/",
  isEditable: false,
};

/** answers: what each tab returns for the read; undefined never answers, like a discarded tab. */
function installBrowser(answers) {
  const closed = [];
  let selected;
  globalThis.ego = {
    createTaskSpace: async (name) => ({ id: 9, taskId: name, name }),
    listTaskSpaces: async () => ({
      taskSpaces: [{ id: 9, taskId: "s", name: "s", ownership: "agent" }],
    }),
    useTaskSpace: (id) => (selected = id),
    closeTaskSpace: async () => closed.push(selected),
    sendCDPMessage(payload) {
      const { id, method, params, sessionId } = JSON.parse(payload);
      const reply = (result) =>
        queueMicrotask(() =>
          globalThis.ego.onCDPMessage(JSON.stringify({ id, result })),
        );
      if (method === "Target.getTargets") {
        const targetInfos = answers.map((_, index) => ({
          targetId: String(index),
          type: "page",
        }));
        reply({ targetInfos });
      } else if (method === "Target.attachToTarget") {
        reply({ sessionId: params.targetId });
      } else if (answers[sessionId] !== undefined) {
        reply({ result: { value: answers[sessionId] } });
      }
    },
  };
  return closed;
}

test.afterEach(() => {
  delete globalThis.ego;
});

test("focusedSelection returns the focused tab without waiting for a discarded one", async () => {
  const closed = installBrowser([null, undefined, SELECTION]);
  const startedAt = performance.now();
  assert.deepEqual(await focusedSelection(), SELECTION);
  assert.ok(performance.now() - startedAt < 400);
  assert.deepEqual(closed, [9]);
});

test("focusedSelection resolves null when no tab has focus", async () => {
  const closed = installBrowser([null, undefined]);
  assert.equal(await focusedSelection(), null);
  assert.deepEqual(closed, [9]);
});
