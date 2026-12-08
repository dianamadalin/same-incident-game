import { createClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

function roleOf(token) {
  const parts = token.split('.');
  if (parts.length < 2) return null;
  try {
    const padded = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(padded);
    return JSON.parse(json).role || null;
  } catch {
    return null;
  }
}

export const supabaseRole = key ? roleOf(key) : null;
export const serviceRoleInBrowser = supabaseRole === 'service_role';
export const supabaseConfigured =
  Boolean(url && key) && !url.includes('your-project') && !key.includes('your-anon-key') && !serviceRoleInBrowser;

export const supabase = supabaseConfigured
  ? createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      realtime: { params: { eventsPerSecond: 8 } },
    })
  : null;

export function friendlyError(error) {
  const message = error?.message || 'Something went wrong.';
  const code = error?.code || '';
  if (code === 'PGRST202' || /could not find the function|schema cache/i.test(message)) {
    return 'The workshop functions are not available yet. Run supabase/schema.sql again in the Supabase SQL editor, then reload this page.';
  }
  if (code === 'PGRST205' || /relation/i.test(message)) {
    return 'The database is missing the workshop tables. Run supabase/schema.sql in the Supabase SQL editor, then reload.';
  }
  if (/failed to fetch|network|load failed/i.test(message)) {
    return 'Cannot reach Supabase. Check the project URL and the network connection.';
  }
  if (/not authorized/i.test(message)) {
    return 'This browser does not have the host key for this session.';
  }
  if (/code taken/i.test(message)) return 'That room code was just taken. Try again.';
  if (/session not found/i.test(message)) return 'No session matches that code.';
  if (/action not available/i.test(message)) return 'That control is not available at this point in the session.';
  return message;
}

export function normalizeSession(row) {
  if (!row) return null;
  let locked = row.locked_rounds ?? [];
  if (typeof locked === 'string') {
    const trimmed = locked.trim();
    if (trimmed.startsWith('[')) {
      try {
        locked = JSON.parse(trimmed);
      } catch {
        locked = [];
      }
    } else {
      locked = trimmed.replace(/[{}"]/g, '').split(',').map((item) => item.trim()).filter(Boolean);
    }
  }
  return {
    id: row.id,
    code: row.code,
    phase: row.phase,
    round: row.round,
    participant_count: row.participant_count ?? 0,
    submission_count: row.submission_count ?? 0,
    locked_rounds: locked,
    created_at: row.created_at ?? null,
  };
}
