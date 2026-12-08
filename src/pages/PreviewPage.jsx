import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { HostScreen } from '../components/HostScreen.jsx';
import { StudentScreen } from '../components/StudentScreen.jsx';
import { studentMode } from '../lib/game.js';

const joinUrl = 'https://workshop.example/s/K7NP';

function votesFor(round, choice, clue, count) {
  return Array.from({ length: count }, () => ({ round, choice, clue }));
}

const summaryVotes = [
  ...votesFor('A', 'duplicate', 'Same attack and impact', 7),
  ...votesFor('A', 'duplicate', 'Later publication date', 2),
  ...votesFor('A', 'duplicate', 'Recovery completed', 1),
  ...votesFor('B', 'new', 'Booking has been restored', 3),
  ...votesFor('B', 'duplicate', 'Same organisation', 3),
  ...votesFor('B', 'update', 'Later publication date', 3),
  ...votesFor('B', 'review', 'Booking has been restored', 3),
  ...votesFor('C', 'new', 'Different organisation and incident details', 8),
  ...votesFor('C', 'duplicate', 'Both involve shipping', 1),
  ...votesFor('C', 'update', 'Both appeared in November', 1),
  ...votesFor('D', 'new', 'Both mention disruption', 2),
  ...votesFor('D', 'duplicate', 'Both are in the Netherlands', 2),
  ...votesFor('D', 'update', 'Both mention disruption', 2),
  ...votesFor('D', 'review', 'Operator and exact date are unknown', 6),
  ...votesFor('ai', 'supported', null, 3),
  ...votesFor('ai', 'unsupported', null, 9),
];

const closedVotes = summaryVotes.filter((vote) => vote.round === 'A');

function session(partial) {
  return {
    code: 'K7NP',
    participant_count: 24,
    submission_count: 0,
    locked_rounds: [],
    ...partial,
  };
}

const hostViews = {
  lobby: {
    label: 'Host lobby',
    session: session({ phase: 'lobby', round: 'A', participant_count: 18, submission_count: 0 }),
    votes: [],
    joinUrl,
  },
  'lobby-local': {
    label: 'Host lobby on localhost',
    session: session({ phase: 'lobby', round: 'A', participant_count: 0 }),
    votes: [],
    joinUrl: 'http://localhost:5173/s/K7NP',
  },
  staged: {
    label: 'Host report ready',
    session: session({ phase: 'staged', round: 'A' }),
    votes: [],
    joinUrl,
  },
  voting: {
    label: 'Host voting open',
    session: session({ phase: 'voting', round: 'B', submission_count: 18, locked_rounds: ['A'] }),
    votes: closedVotes,
    joinUrl,
  },
  closed: {
    label: 'Host results',
    session: session({ phase: 'closed', round: 'A', submission_count: 10, locked_rounds: ['A'] }),
    votes: closedVotes,
    joinUrl,
  },
  revealed: {
    label: 'Host explanation',
    session: session({ phase: 'revealed', round: 'A', submission_count: 10, locked_rounds: ['A'] }),
    votes: closedVotes,
    joinUrl,
  },
  'd-closed': {
    label: 'Host D closed',
    session: session({ phase: 'closed', round: 'D', submission_count: 12, participant_count: 24, locked_rounds: ['A', 'B', 'C', 'D'] }),
    votes: summaryVotes,
    joinUrl,
  },
  'ai-open': {
    label: 'Host AI vote open',
    session: session({ phase: 'ai_voting', round: 'D', submission_count: 11, locked_rounds: ['A', 'B', 'C', 'D'] }),
    votes: summaryVotes,
    joinUrl,
  },
  'ai-closed': {
    label: 'Host AI results',
    session: session({ phase: 'ai_closed', round: 'D', submission_count: 12, locked_rounds: ['A', 'B', 'C', 'D', 'ai'] }),
    votes: summaryVotes,
    joinUrl,
  },
  'ai-revealed': {
    label: 'Host D and AI revealed',
    session: session({ phase: 'revealed', round: 'D', submission_count: 12, locked_rounds: ['A', 'B', 'C', 'D', 'ai'] }),
    votes: summaryVotes,
    joinUrl,
  },
  summary: {
    label: 'Class summary',
    session: session({ phase: 'summary', round: 'summary', participant_count: 12, locked_rounds: ['A', 'B', 'C', 'D', 'ai'] }),
    votes: summaryVotes,
    joinUrl,
  },
};

export function PreviewPage() {
  const { view } = useParams();
  if (!view) return <PreviewIndex />;
  if (view === 'student-play') return <StudentPlay />;
  if (view.startsWith('student-')) return <StudentFixture view={view} />;
  const host = hostViews[view];
  if (!host) return <PreviewIndex />;
  return (
    <HostScreen
      session={host.session}
      votes={host.votes}
      joinUrl={host.joinUrl}
      onAction={() => {}}
      busy={false}
      error=""
    />
  );
}

function PreviewIndex() {
  const studentLinks = [
    ['student-join', 'Student join'],
    ['student-wait', 'Student waiting'],
    ['student-staged', 'Student report, voting closed'],
    ['student-vote', 'Student action choices'],
    ['student-clue', 'Student clue choices'],
    ['student-received', 'Vote received'],
    ['student-shut', 'Voting closed'],
    ['student-ai', 'AI challenge'],
    ['student-reveal', 'Explanation on the phone'],
    ['student-summary', 'End of session'],
    ['student-play', 'Click through a phone vote'],
  ];
  return (
    <main className="mx-auto max-w-3xl px-5 py-8">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-rust">Layout check</p>
      <h1 className="mt-2 font-display text-5xl font-semibold italic">Preview</h1>
      <p className="mt-3 max-w-xl text-navy/70">
        These screens use sample votes. They are not a live room, and this page includes the answer key. Don’t project it during the vote.
      </p>
      <h2 className="mt-8 text-sm font-bold uppercase tracking-[0.16em] text-tide">Host</h2>
      <ul className="mt-3 space-y-2">
        {Object.entries(hostViews).map(([id, item]) => (
          <li key={id}>
            <Link className="text-lg font-semibold underline decoration-navy/20 underline-offset-4" to={`/preview/${id}`}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="mt-8 text-sm font-bold uppercase tracking-[0.16em] text-tide">Student</h2>
      <ul className="mt-3 space-y-2">
        {studentLinks.map(([id, label]) => (
          <li key={id}>
            <Link className="text-lg font-semibold underline decoration-navy/20 underline-offset-4" to={`/preview/${id}`}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-sm">
        <Link to="/" className="underline decoration-navy/30 underline-offset-4">
          Back to the start
        </Link>
      </p>
    </main>
  );
}

function StudentFixture({ view }) {
  const base = {
    code: 'K7NP',
    phase: 'voting',
    round: 'A',
    saved: null,
    step: 'action',
    choice: null,
    clue: null,
    joining: false,
    submitting: false,
    notice: '',
    onJoin: () => {},
    onChoice: () => {},
    onClue: () => {},
    onBack: () => {},
    onSubmit: () => {},
  };
  const fixtures = {
    'student-join': { ...base, phase: 'lobby', mode: 'join' },
    'student-wait': { ...base, phase: 'lobby', mode: 'waiting' },
    'student-staged': { ...base, phase: 'staged', mode: 'staged' },
    'student-vote': { ...base, mode: 'voting' },
    'student-clue': { ...base, mode: 'voting', step: 'clue', choice: 'new', round: 'C' },
    'student-received': {
      ...base,
      mode: 'received',
      saved: { choice: 'duplicate', clue: 'Same attack and impact' },
    },
    'student-shut': { ...base, phase: 'closed', mode: 'shut' },
    'student-ai': { ...base, phase: 'ai_voting', round: 'D', mode: 'ai' },
    'student-reveal': { ...base, phase: 'revealed', round: 'D', mode: 'revealed' },
    'student-summary': { ...base, phase: 'summary', round: 'summary', mode: 'summary' },
  };
  if (!fixtures[view]) return <PreviewIndex />;
  return <StudentScreen {...fixtures[view]} />;
}

function StudentPlay() {
  const [phase, setPhase] = useState('lobby');
  const [joined, setJoined] = useState(false);
  const [choice, setChoice] = useState(null);
  const [clue, setClue] = useState(null);
  const [step, setStep] = useState('action');
  const [saved, setSaved] = useState(null);
  const round = phase === 'ai_voting' ? 'D' : 'A';
  const mode = studentMode({ phase, joined, voted: Boolean(saved) });

  return (
    <div>
      <StudentScreen
        code="K7NP"
        phase={phase}
        round={round}
        mode={joined ? mode : 'join'}
        saved={saved}
        step={step}
        choice={choice}
        clue={clue}
        joining={false}
        submitting={false}
        notice=""
        onJoin={() => setJoined(true)}
        onChoice={(next) => {
          setChoice(next);
          if (phase === 'voting') setStep('clue');
        }}
        onClue={setClue}
        onBack={() => {
          setStep('action');
          setClue(null);
        }}
        onSubmit={() => {
          if (phase === 'ai_voting') setSaved({ choice, clue: null });
          else setSaved({ choice, clue });
        }}
      />
      <div className="mx-auto flex max-w-md gap-2 px-4 pb-6">
        <button type="button" className="rounded-full bg-navy px-3 py-2 text-xs font-semibold text-paper" onClick={() => { setPhase('voting'); setSaved(null); setStep('action'); setChoice(null); }}>
          Open A
        </button>
        <button type="button" className="rounded-full bg-navy px-3 py-2 text-xs font-semibold text-paper" onClick={() => setPhase('closed')}>
          Close
        </button>
        <button type="button" className="rounded-full bg-navy px-3 py-2 text-xs font-semibold text-paper" onClick={() => setPhase('revealed')}>
          Reveal
        </button>
        <button
          type="button"
          className="rounded-full bg-navy px-3 py-2 text-xs font-semibold text-paper"
          onClick={() => {
            setPhase('ai_voting');
            setSaved(null);
            setChoice(null);
          }}
        >
          AI
        </button>
      </div>
    </div>
  );
}
