import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { StudentScreen } from '../components/StudentScreen.jsx';
import { useSession } from '../hooks/useSession.js';
import { reportById } from '../lib/content.js';
import { studentMode, voteRoundFor } from '../lib/game.js';
import { friendlyError, supabase } from '../lib/supabase.js';
import { clearVote, getParticipantId, hasJoined, markJoined, readVote, saveVote } from '../lib/storage.js';

export function StudentPage() {
  const { code: raw = '' } = useParams();
  const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  const participantId = useMemo(() => getParticipantId(), []);
  const { session, loading, error } = useSession(code);
  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [choice, setChoice] = useState(null);
  const [clue, setClue] = useState(null);
  const [step, setStep] = useState('action');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [saved, setSaved] = useState(null);

  useEffect(() => {
    document.title = 'Same Incident?';
  }, []);

  useEffect(() => {
    if (session && hasJoined(session.id)) setJoined(true);
  }, [session?.id]);

  const roundKey = voteRoundFor(session);

  useEffect(() => {
    setChoice(null);
    setClue(null);
    setStep('action');
    setNotice('');
    if (!session || !roundKey) {
      setSaved(null);
      return;
    }
    setSaved(readVote(session.id, roundKey));
  }, [session?.id, session?.phase, session?.round, roundKey]);

  useEffect(() => {
    if (!supabase || !session || !joined || !roundKey) return undefined;
    let cancelled = false;
    const startedAt = Date.now();
    supabase
      .rpc('own_vote', {
        p_session: session.id,
        p_participant: participantId,
        p_round: roundKey,
      })
      .then(({ data, error: rpcError }) => {
        if (cancelled || rpcError) return;
        if (data?.length) {
          const vote = { choice: data[0].choice, clue: data[0].clue, savedAt: Date.now() };
          saveVote(session.id, roundKey, vote);
          setSaved(vote);
          return;
        }
        if (session.phase !== 'voting' && session.phase !== 'ai_voting') return;
        const local = readVote(session.id, roundKey);
        if (local?.savedAt && local.savedAt > startedAt) return;
        clearVote(session.id, roundKey);
        setSaved(null);
      });
    return () => {
      cancelled = true;
    };
  }, [session?.id, session?.phase, roundKey, joined, participantId]);

  async function onJoin() {
    if (!supabase) return;
    setJoining(true);
    setNotice('');
    const { data, error: rpcError } = await supabase.rpc('join_session', {
      p_code: code,
      p_participant: participantId,
    });
    setJoining(false);
    if (rpcError) {
      setNotice(friendlyError(rpcError));
      return;
    }
    markJoined(data.id);
    setJoined(true);
  }

  async function onSubmit() {
    if (!supabase || !session) return;
    const round = voteRoundFor(session);
    if (!round || !choice) return;
    if (round !== 'ai') {
      const report = reportById(session.round);
      if (!clue || !report?.clues.includes(clue)) return;
    }
    setSubmitting(true);
    setNotice('');
    const { data, error: rpcError } = await supabase.rpc('cast_vote', {
      p_session: session.id,
      p_participant: participantId,
      p_round: round,
      p_choice: choice,
      p_clue: round === 'ai' ? null : clue,
    });
    setSubmitting(false);
    if (rpcError) {
      setNotice(friendlyError(rpcError));
      return;
    }
    if (data === 'ok') {
      const vote = { choice, clue: round === 'ai' ? null : clue, savedAt: Date.now() };
      saveVote(session.id, round, vote);
      setSaved(vote);
      return;
    }
    if (data === 'closed') setNotice('Voting closed before this vote counted.');
    else if (data === 'not_joined') {
      setJoined(false);
      setNotice('Join the room again.');
    } else if (data === 'missing') setNotice('This session is no longer available.');
    else setNotice('That vote could not be saved.');
  }

  if (loading) {
    return <StudentScreen code={code} mode="loading" />;
  }
  if (!session) {
    return (
      <div>
        <StudentScreen code={code} mode="missing" notice={error} />
        <p className="mx-auto max-w-md px-4 pb-8 text-sm">
          <Link to="/" className="font-semibold text-tide underline decoration-tide/30 underline-offset-4">
            Enter a different code
          </Link>
        </p>
      </div>
    );
  }

  const mode = studentMode({ phase: session.phase, joined, voted: Boolean(saved) });

  return (
    <StudentScreen
      code={code}
      phase={session.phase}
      round={session.round}
      mode={mode}
      saved={saved}
      step={step}
      choice={choice}
      clue={clue}
      onJoin={onJoin}
      onChoice={(next) => {
        setChoice(next);
        setNotice('');
        if (session.phase === 'voting') setStep('clue');
      }}
      onClue={(next) => {
        setClue(next);
        setNotice('');
      }}
      onBack={() => {
        setStep('action');
        setClue(null);
      }}
      onSubmit={onSubmit}
      joining={joining}
      submitting={submitting}
      notice={notice}
    />
  );
}
