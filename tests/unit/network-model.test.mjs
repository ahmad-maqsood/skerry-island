import assert from "node:assert/strict";
import test from "node:test";
import { sortBluetooth, unpairedNearby } from "../../src/features/quick-controls/networks/networkModel.ts";

test("Bluetooth lists drop nameless devices and what is paired already", () => {
  const dev = (id, name, over) => ({ id, name, paired: false, connected: false, ...over });
  assert.deepEqual(sortBluetooth([dev("1", "B"), dev("2", " "), dev("3", "A", { connected: true })]).map((d) => d.id), ["3", "1"]);
  assert.deepEqual(unpairedNearby([dev("1", "Mouse"), dev("2", "Buds"), dev("3", "Old", { paired: true })], [dev("1", "Mouse", { paired: true })]).map((d) => d.id), ["2"]);
});
