const PARTICIPANT = 'same-incident-participant';
const HOST_PREFIX = 'same-incident-host:';
const JOINED = 'same-incident-joined';
const VOTES = 'same-incident-votes';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function getParticipantId() {
  try {
    let id = localStorage.getItem(PARTICIPANT);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(PARTICIPANT, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

export function hostStorageKey(code) {
  return `${HOST_PREFIX}${code}`;
}

export function saveHostToken(code, token) {
  localStorage.setItem(hostStorageKey(code), token);
}

export function readHostToken(code) {
  try {
    return localStorage.getItem(hostStorageKey(code));
  } catch {
    return null;
  }
}

export function markJoined(sessionId) {
  const all = readJson(JOINED, []);
  if (!all.includes(sessionId)) {
    all.push(sessionId);
    localStorage.setItem(JOINED, JSON.stringify(all));
  }
}

export function hasJoined(sessionId) {
  return readJson(JOINED, []).includes(sessionId);
}

export function saveVote(sessionId, round, vote) {
  const all = readJson(VOTES, {});
  all[sessionId] = { ...(all[sessionId] || {}), [round]: vote };
  localStorage.setItem(VOTES, JSON.stringify(all));
}

export function readVote(sessionId, round) {
  return readJson(VOTES, {})[sessionId]?.[round] ?? null;
}

export function clearVote(sessionId, round) {
  const all = readJson(VOTES, {});
  if (!all[sessionId]) return;
  delete all[sessionId][round];
  localStorage.setItem(VOTES, JSON.stringify(all));
}

export function generateCode() {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => ALPHABET[byte % ALPHABET.length]).join('');
}
