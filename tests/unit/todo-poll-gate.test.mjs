import test from "node:test";
import assert from "node:assert/strict";
import { createTodoPollGate, TODO_BACKUP_POLL_MS } from "../../src/features/todos/todoPollGate.ts";

test("without a watcher every tick reads", () => {
  const gate = createTodoPollGate(() => 0);
  gate.started();
  gate.finished({});
  assert.equal(gate.due(), true);
});

test("with a watcher only changes, unfinished syncs and the backup read", () => {
  let now = 1000;
  const gate = createTodoPollGate(() => now);
  gate.setWatching(true);
  assert.equal(gate.due(), true);
  gate.started();
  gate.finished({});
  assert.equal(gate.due(), false);
  gate.request();
  assert.equal(gate.due(), true);
  gate.started();
  gate.finished({ deferred: true });
  assert.equal(gate.due(), true);
  gate.started();
  gate.finished({ blocked: true });
  assert.equal(gate.due(), true);
  gate.started();
  now += TODO_BACKUP_POLL_MS;
  assert.equal(gate.due(), true);
});

test("a change during a read is not lost", () => {
  const gate = createTodoPollGate(() => 0);
  gate.setWatching(true);
  gate.started();
  gate.request();
  gate.finished({});
  assert.equal(gate.due(), true);
});
