import assert from "node:assert/strict";
import test from "node:test";
import {
  isValidWifiPassword, signalBars, sortBluetooth, sortWifi, unpairedNearby, wifiAction,
} from "../../src/features/quick-controls/networks/networkModel.ts";

const net = (over) => ({ ssid: "a", signal: 50, security: "personal", connected: false, known: false, ...over });

test("signal becomes one to four bars", () => {
  assert.deepEqual([0, 24, 25, 49, 50, 74, 75, 100].map(signalBars), [1, 1, 2, 2, 3, 3, 4, 4]);
});

test("a new protected network asks for a password, a saved or open one does not", () => {
  assert.equal(wifiAction(net({})), "askPassword");
  assert.equal(wifiAction(net({ known: true })), "connect");
  assert.equal(wifiAction(net({ security: "open" })), "connect");
  assert.equal(wifiAction(net({ security: "enterprise" })), "windows");
  assert.equal(wifiAction(net({ security: "unsupported" })), "windows");
});

test("a WPA password is 8 to 63 characters or a 64 digit hex key", () => {
  assert.equal(isValidWifiPassword("short"), false);
  assert.equal(isValidWifiPassword("longenough"), true);
  assert.equal(isValidWifiPassword("x".repeat(64)), false);
  assert.equal(isValidWifiPassword("a".repeat(64)), true);
});

test("networks sort connected, then saved, then by signal", () => {
  const sorted = sortWifi([net({ ssid: "weak", signal: 10 }), net({ ssid: "saved", known: true, signal: 20 }), net({ ssid: "strong", signal: 90 }), net({ ssid: "now", connected: true, signal: 5 })]);
  assert.deepEqual(sorted.map((n) => n.ssid), ["now", "saved", "strong", "weak"]);
});

test("Bluetooth lists drop nameless devices and what is paired already", () => {
  const dev = (id, name, over) => ({ id, name, paired: false, connected: false, ...over });
  assert.deepEqual(sortBluetooth([dev("1", "B"), dev("2", " "), dev("3", "A", { connected: true })]).map((d) => d.id), ["3", "1"]);
  assert.deepEqual(unpairedNearby([dev("1", "Mouse"), dev("2", "Buds"), dev("3", "Old", { paired: true })], [dev("1", "Mouse", { paired: true })]).map((d) => d.id), ["2"]);
});
