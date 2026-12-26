import assert from "node:assert/strict";
import test from "node:test";
import { parseTodoArchives, parseTodos } from "../../src/features/todos/normalize.ts";

const kept = { id: "a", title: "keep", completed: false, createdAt: 1 };

test("an invalid entry does not empty the todo list", () => {
  assert.deepEqual(parseTodos(JSON.stringify([null, kept, 5])), [kept]);
});

test("invalid entries do not empty the archives", () => {
  const archives = parseTodoArchives(JSON.stringify([null, { date: "2026-12-25", todos: [null, kept] }]));
  assert.equal(archives.length, 1);
  assert.deepEqual(archives[0].todos, [kept]);
});
