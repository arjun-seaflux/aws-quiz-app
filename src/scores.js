// Guest scores live in localStorage (same key/format as before accounts existed).
const STORAGE_KEY = "dva_paper_scores";
export const PASS_MARK = 72;

export function loadLocalScores() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(atob(raw)) : {};
  } catch {
    return {};
  }
}

export function saveLocalScores(scores) {
  try { localStorage.setItem(STORAGE_KEY, btoa(JSON.stringify(scores))); } catch { /* storage unavailable */ }
}
