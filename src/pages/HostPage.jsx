import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { HostScreen } from '../components/HostScreen.jsx';
import { useSession } from '../hooks/useSession.js';
import { friendlyError, normalizeSession, supabase } from '../lib/supabase.js';
import { readHostToken } from '../lib/storage.js';

export function HostPage() {
  const { code: raw = '' } = useParams();
  const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  const token = useMemo(() => readHostToken(code), [code]);
  const { session, setSession, loading, error, reload } = useSession(code);
  const [votes, setVotes] = useState([]);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const joinUrl = `${window.location.origin}/s/${code}`;
  const lockedKey = (session?.locked_rounds || []).join('|');

  useEffect(() => {
    document.title = `Host ${code} · Same Incident?`;
  }, [code]);

  useEffect(() => {
    if (!supabase || !session?.id || !lockedKey) {
      if (!lockedKey) setVotes([]);
      return undefined;
    }
    let cancelled = false;
    supabase
      .from('votes')
      .select('round, choice, clue')
      .eq('session_id', session.id)
      .then(({ data, error: queryError }) => {
        if (cancelled || queryError) return;
        setVotes(data ?? []);
      });
    return () => {
      cancelled = true;
    };
  }, [session?.id, lockedKey]);

  async function onAction(action) {
    if (!supabase || !token) return;
    setBusy(true);
    setActionError('');
    const { data, error: rpcError } = await supabase.rpc('host_action', {
      p_code: code,
      p_token: token,
      p_action: action,
    });
    if (rpcError) {
      setActionError(friendlyError(rpcError));
      setBusy(false);
      return;
    }
    setSession(normalizeSession(data));
    setBusy(false);
    reload();
  }

  if (!token) {
    return (
      <DarkMessage
        title="This browser can’t host this room."
        body="The host key stays on the computer that created the session. Open the original browser, or create a new session on this laptop."
      />
    );
  }
  if (loading) return <DarkMessage title="Opening the room…" />;
  if (!session) return <DarkMessage title="No session matches that code." body={error} />;

  return (
    <HostScreen
      session={session}
      votes={votes}
      joinUrl={joinUrl}
      onAction={onAction}
      busy={busy}
      error={actionError || (!session && error) || ''}
    />
  );
}

function DarkMessage({ title, body }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-deep px-6 text-center text-paper">
      <div className="max-w-xl">
        <h1 className="font-display text-5xl font-semibold italic">Same Incident?</h1>
        <p className="mt-6 text-2xl">{title}</p>
        {body ? <p className="mt-3 text-white/70">{body}</p> : null}
        <Link to="/" className="mt-8 inline-block text-sm font-semibold underline decoration-white/30 underline-offset-4">
          Back to the start
        </Link>
      </div>
    </main>
  );
}
