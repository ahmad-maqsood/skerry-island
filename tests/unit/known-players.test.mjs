import assert from "node:assert/strict";
import test from "node:test";
import { sourceDisplayName } from "../../src/features/media/sourceNames.ts";

const named = (id) => sourceDisplayName({}, id, id);

test("raw Windows app ids read as the app's name", () => {
  for (const [id, name] of [
    ["5319275A.WhatsAppDesktop_cv1g1gvanyjgm!App", "WhatsApp"],
    ["4DF9E0F8.Netflix_mcm4njqhnhss8!Netflix.App", "Netflix"],
    ["Microsoft.ScreenSketch_8wekyb3d8bbwe!App", "Snipping Tool"],
    ["Microsoft.ZuneMusic_8wekyb3d8bbwe!Microsoft.ZuneMusic", "Media Player"],
    ["AppleInc.AppleMusicWin_nzyj5cx40ttqa!App", "Apple Music"],
    ["AmazonVideo.PrimeVideo_pwbj9vvecjh7j!App", "Prime Video"],
    ["FACEBOOK.317180B0BB486_8xx8rvfyw5nnt!App", "Messenger"],
    ["com.squirrel.Discord.Discord", "Discord"],
    ["MSEdge", "Edge"],
    ["308046B0AF4A39CB", "Firefox"],
    ["C:\\\\Apps\\\\Telegram.exe", "Telegram"],
  ]) {
    assert.equal(named(id), name, id);
  }
});

test("an unknown app keeps a readable label, and the user's own name wins", () => {
  assert.equal(named("1234ABCD.SomePlayer_8wekyb3d8bbwe!App"), "Some Player");
  assert.equal(sourceDisplayName({}, "myplayer.exe", "Myplayer"), "Myplayer");
  assert.equal(named("SomeApp"), "SomeApp");
  // A folder's name does not decide the app's.
  assert.equal(sourceDisplayName({}, "C:\\Steam\\tunes.exe", "Tunes"), "Tunes");
  assert.equal(sourceDisplayName({ "chrome.exe": "YouTube" }, "chrome.exe", "Chrome"), "YouTube");
});

test("Metrolist's desktop id reads as its name", () => {
  for (const id of ["Metrolist.Desktop", "Metrolist.exe"]) {
    assert.equal(sourceDisplayName({}, id, id), "Metrolist");
  }
});
