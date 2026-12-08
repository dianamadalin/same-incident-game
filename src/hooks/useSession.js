import { useCallback, useEffect, useState } from 'react';
import { friendlyError, normalizeSession, supabase } from '../lib/supabase.js';

const sessionColumns = 'id, code, phase, round, participant_count, submission_count, locked_rounds, created_at';

export function useSession(code) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    if (!supabase || !code) return null;
    const { data, error: queryError } = await supabase
      .from('sessions')
      .select(sessionColumns)
      .eq('code', code)
      .maybeSingle();
    if (queryError) {
      setError(friendlyError(queryError));
      return null;
    }
    const next = normalizeSession(data);
    setSession(next);
    setError(next ? null : 'No session matches that code.');
    return next;
  }, [code]);

  useEffect(() => {
    if (!code) {
      setLoading(false);
      setError('Missing room code.');
      return undefined;
    }
    if (!supabase) {
      setLoading(false);
      setError('Supabase is not configured yet.');
      return undefined;
    }

    let cancelled = false;
    let channel;
    let timer;

    async function pull(initial) {
      const { data, error: queryError } = await supabase
        .from('sessions')
        .select(sessionColumns)
        .eq('code', code)
        .maybeSingle();
      if (cancelled) return null;
      if (queryError) {
        if (initial) setError(friendlyError(queryError));
        setLoading(false);
        return null;
      }
      const next = normalizeSession(data);
      setSession(next);
      setError(next ? null : 'No session matches that code.');
      setLoading(false);
      return next;
    }

    pull(true).then((next) => {
      if (cancelled || !next) return;
      channel = supabase
        .channel(`session-${next.id}`)
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'sessions', filter: `id=eq.${next.id}` },
          (payload) => {
            setSession(normalizeSession(payload.new));
            setError(null);
          },
        )
        .subscribe();
      timer = setInterval(() => {
        pull(false);
      }, 2000);
    });

    return () => {
      cancelled = true;
      clearInterval(timer);
      if (channel) supabase.removeChannel(channel);
    };
  }, [code]);

  return { session, setSession, loading, error, reload };
}
