export const ASSESSMENT_KEY = "digilearn_assessments_v1";
const MAX_ATTEMPTS = 200;
const MAX_RAW_LENGTH = 500_000;
const SAFE_ID = /^[a-z0-9][a-z0-9-]{0,160}$/;
export type Attempt = { assessmentId: string; courseId: string; score: number; passed: boolean; completedAt: string };
export function parseAttempts(raw: string | null): Attempt[] {
  if (!raw || raw.length > MAX_RAW_LENGTH) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.slice(-MAX_ATTEMPTS).flatMap((entry) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
      const item = entry as Record<string, unknown>;
      if (typeof item.assessmentId !== "string" || typeof item.courseId !== "string" || !SAFE_ID.test(item.assessmentId) || !SAFE_ID.test(item.courseId)) return [];
      if (typeof item.score !== "number" || !Number.isInteger(item.score) || item.score < 0 || item.score > 100) return [];
      if (typeof item.passed !== "boolean" || typeof item.completedAt !== "string" || !Number.isFinite(Date.parse(item.completedAt))) return [];
      return [{ assessmentId: item.assessmentId as string, courseId: item.courseId as string, score: item.score, passed: item.passed, completedAt: item.completedAt }];
    });
  } catch { return []; }
}
export function saveAttemptToStorage(storage: Pick<Storage, "getItem" | "setItem">, attempt: Attempt): boolean {
  try {
    const raw = storage.getItem(ASSESSMENT_KEY);
    const previous = parseAttempts(raw);
    if (raw !== null) {
      if (raw.length > MAX_RAW_LENGTH) return false;
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length !== previous.length) return false;
    }
    if (parseAttempts(JSON.stringify([attempt])).length !== 1 || previous.length >= MAX_ATTEMPTS) return false;
    if (storage.getItem(ASSESSMENT_KEY) !== raw) return false;
    storage.setItem(ASSESSMENT_KEY, JSON.stringify([...previous, attempt]));
    return true;
  }
  catch { return false; }
}
export function saveAttempt(attempt: Attempt): boolean {
  try { return saveAttemptToStorage(window.localStorage, attempt); }
  catch { return false; }
}
