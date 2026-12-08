import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { friendlyError, serviceRoleInBrowser, supabase, supabaseConfigured } from '../lib/supabase.js';
import { generateCode, saveHostToken } from '../lib/storage.js';

export function HomePage() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function createSession() {
    if (!supabase) return;
    setBusy(true);
    setError('');
    const token = crypto.randomUUID();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const nextCode = generateCode();
      const { error: rpcError } = await supabase.rpc('create_session', { p_code: nextCode, p_token: token });
      if (!rpcError) {
        saveHostToken(nextCode, token);
        navigate(`/host/${nextCode}`);
        return;
      }
      if (!/code taken/i.test(rpcError.message || '')) {
        setError(friendlyError(rpcError));
        setBusy(false);
        return;
      }
    }
    setError('Could not open a room. Try again.');
    setBusy(false);
  }

  function enterRoom(event) {
    event.preventDefault();
    const next = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (next.length !== 4) {
      setError('Enter the 4-character join code.');
      return;
    }
    navigate(`/s/${next}`);
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-center px-5 py-10">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-rust">Maritime cyber workshop</p>
      <h1 className="mt-2 font-display text-6xl font-semibold italic leading-none">Same Incident?</h1>
      <p className="mt-4 max-w-xl text-lg leading-snug text-navy/75">
        A live vote on whether each new report is the same maritime cyber incident, an update, or something else.
      </p>

      {!supabaseConfigured ? <SetupNotice /> : null}

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <section className="rounded-3xl bg-navy p-6 text-paper">
          <h2 className="font-display text-3xl font-semibold">Host</h2>
          <p className="mt-2 text-white/70">Open this on the projector. Students join from the QR code.</p>
          <button
            type="button"
            className="mt-6 min-h-14 w-full rounded-2xl bg-rust px-4 text-lg font-semibold text-white disabled:opacity-50"
            onClick={createSession}
            disabled={!supabaseConfigured || busy}
          >
            {busy ? 'Creating…' : 'Create a session'}
          </button>
        </section>
        <section className="rounded-3xl bg-white p-6 shadow-sheet">
          <h2 className="font-display text-3xl font-semibold">Join with a code</h2>
          <p className="mt-2 text-navy/70">Use this if the camera can’t read the QR code.</p>
          <form className="mt-6 flex gap-2" onSubmit={enterRoom}>
            <label className="sr-only" htmlFor="join-code">
              Join code
            </label>
            <input
              id="join-code"
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              maxLength={4}
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              inputMode="text"
              placeholder="K7NP"
              className="min-h-14 w-full rounded-2xl border-2 border-navy/15 px-3 text-center font-mono text-2xl tracking-[0.2em] uppercase"
            />
            <button type="submit" className="min-h-14 rounded-2xl bg-navy px-4 font-semibold text-paper">
              Enter
            </button>
          </form>
        </section>
      </div>
      {error ? <p className="mt-4 text-rust">{error}</p> : null}
      <p className="mt-8 text-sm text-navy/50">
        <Link to="/preview" className="underline decoration-navy/30 underline-offset-4">
          Preview the screens
        </Link>
      </p>
    </main>
  );
}

function SetupNotice() {
  return (
    <div className="mt-6 rounded-2xl border border-rust/30 bg-white p-4 text-sm leading-relaxed">
      {serviceRoleInBrowser ? (
        <p>The service role key must not go in the browser. Use the anon public key in `.env.local`, then restart.</p>
      ) : (
        <>
          <p className="font-semibold">Connect Supabase before the workshop.</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>Create a project and run `supabase/schema.sql` in the SQL editor.</li>
            <li>Copy `.env.example` to `.env.local` and add the project URL and anon key.</li>
            <li>Restart the app, deploy it to a public HTTPS address, and create the session there.</li>
          </ol>
        </>
      )}
    </div>
  );
}
