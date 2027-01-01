import test from "node:test";
import assert from "node:assert/strict";
import { ASSESSMENT_KEY, parseAttempts, saveAttemptToStorage } from "../lib/assessment-attempts";
import { EMPTY_PROGRESS, NOTES_KEY, PROGRESS_KEY, canSafelyRewriteLearningRecord, updateStoredProgress, writeLearningRecord } from "../lib/learning-storage";
import { canSafelyRewritePractice } from "../lib/practice-storage";
import { GET } from "../app/api/live/route";

class MemoryStorage {
  values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
}

test("progress updates preserve other tabs' completed lessons and reject unsupported records", () => {
  const storage = new MemoryStorage();
  storage.setItem(PROGRESS_KEY, JSON.stringify({ ...EMPTY_PROGRESS, completedLessonIds: ["other-lesson"] }));
  const result = updateStoredProgress(storage, EMPTY_PROGRESS, state => ({ ...state, completedLessonIds: [...state.completedLessonIds, "current-lesson"] }));
  assert.equal(result.saved, true);
  assert.deepEqual(result.progress.completedLessonIds, ["other-lesson", "current-lesson"]);
  const future = '{"version":3,"completedLessonIds":["future"]}';
  storage.setItem(PROGRESS_KEY, future);
  assert.equal(updateStoredProgress(storage, EMPTY_PROGRESS, state => ({ ...state, completedLessonIds: ["current-lesson"] })).saved, false);
  assert.equal(storage.getItem(PROGRESS_KEY), future);
});

test("note writes preserve unreadable records, stale snapshots and all notes at capacity", () => {
  const storage = new MemoryStorage();
  const note = { id: "c::l", courseId: "c", lessonId: "l", body: "A note", updatedAt: "2026-12-30" };
  const valid = JSON.stringify([note]);
  storage.setItem(NOTES_KEY, "{broken");
  assert.equal(writeLearningRecord(storage, NOTES_KEY, valid), false);
  assert.equal(storage.getItem(NOTES_KEY), "{broken");
  storage.setItem(NOTES_KEY, valid);
  assert.equal(writeLearningRecord(storage, NOTES_KEY, "[]", null), false);
  assert.equal(canSafelyRewriteLearningRecord(NOTES_KEY, JSON.stringify(Array.from({ length: 501 }, (_, i) => ({ ...note, id: `c::l-${i}`, lessonId: `l-${i}` })))), false);
  assert.equal(canSafelyRewriteLearningRecord(NOTES_KEY, JSON.stringify([note, { ...note, body: "Different note" }])), false);
  assert.equal(storage.getItem(NOTES_KEY), valid);
});

test("blocked reads cannot trigger learning writes", () => {
  let writes = 0;
  const blocked = { getItem() { throw new Error("blocked"); }, setItem() { writes++; } };
  assert.equal(updateStoredProgress(blocked, EMPTY_PROGRESS, state => state).saved, false);
  assert.equal(writeLearningRecord(blocked, NOTES_KEY, "[]"), false);
  assert.equal(writes, 0);
});

test("practice recovery preserves unknown cards and rejects out-of-range state", () => {
  const valid = { cards: { "python::0": { box: 2, due: 1, seen: 3, correct: 2 } }, streak: 1, lastDay: "2026-12-30" };
  const allowed = new Set(["python::0"]);
  assert.equal(canSafelyRewritePractice(JSON.stringify(valid), allowed), true);
  assert.equal(canSafelyRewritePractice(JSON.stringify(valid), new Set()), false);
  assert.equal(canSafelyRewritePractice(JSON.stringify({ ...valid, streak: -1 }), allowed), false);
});

test("assessment attempts are not overwritten when full or unreadable", () => {
  const storage = new MemoryStorage();
  const attempt = { assessmentId: "a", courseId: "c", score: 80, passed: true, completedAt: "2026-12-30" };
  assert.deepEqual(parseAttempts(JSON.stringify([{ ...attempt, assessmentId: 123 }])), []);
  assert.equal(saveAttemptToStorage(storage, attempt), true);
  const full = JSON.stringify(Array.from({ length: 200 }, () => attempt));
  storage.setItem(ASSESSMENT_KEY, full);
  assert.equal(saveAttemptToStorage(storage, attempt), false);
  assert.equal(storage.getItem(ASSESSMENT_KEY), full);
  storage.setItem(ASSESSMENT_KEY, "{broken");
  assert.equal(saveAttemptToStorage(storage, attempt), false);
  assert.equal(storage.getItem(ASSESSMENT_KEY), "{broken");
});

test("liveness reports server reachability without browser storage", async () => {
  const response = GET();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  assert.deepEqual(await response.json(), { status: "live", workspace: "local-first" });
});
