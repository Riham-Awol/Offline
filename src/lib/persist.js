// Every storage access is guarded: private windows / blocked storage must never break the experience.
export function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}
export function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* ignore */
  }
}
export const loadBool = (k, f) => !!loadJSON(k, f)
export const saveBool = (k, v) => saveJSON(k, !!v)
