import { useState } from 'react';
import { aiChallenge, baseline, reportById, reports, showsAiClaim } from '../lib/content.js';
import {
  aiSpotRate,
  availableActions,
  choiceBars,
  formatCode,
  mostDivided,
  paceHint,
  roundTitle,
  statusLabel,
  topClues,
} from '../lib/game.js';
import { BarList } from './BarList.jsx';
import { JoinQr } from './JoinQr.jsx';
import { ReportCard } from './ReportCard.jsx';

export function HostScreen({ session, votes, joinUrl, onAction, busy, error }) {
  if (session.phase === 'lobby') {
    return (
      <Lobby
        session={session}
        joinUrl={joinUrl}
        onAction={onAction}
        busy={busy}
        error={error}
      />
    );
  }
  if (session.phase === 'summary') {
    return <Summary session={session} votes={votes} />;
  }
  return (
    <LiveSession
      session={session}
      votes={votes}
      joinUrl={joinUrl}
      onAction={onAction}
      busy={busy}
      error={error}
    />
  );
}

function Frame({ children, session, joinUrl }) {
  return (
    <div className="flex h-dvh flex-col bg-deep text-paper">
      <header className="flex shrink-0 items-center justify-between gap-6 px-8 py-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-rust">Maritime cyber workshop</p>
          <h1 className="font-display text-3xl font-semibold italic leading-none">Same Incident?</h1>
        </div>
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/50">{statusLabel(session.phase)}</p>
          <p className="text-xl font-semibold">{roundTitle(session)}</p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-semibold tabular-nums leading-none">{session.participant_count}</p>
          <p className="text-sm text-white/60">joined</p>
          {joinUrl ? (
            <p className="mt-1 whitespace-nowrap font-mono text-sm tracking-[0.2em] text-white/80">{formatCode(session.code)}</p>
          ) : null}
        </div>
      </header>
      {children}
    </div>
  );
}

function Lobby({ session, joinUrl, onAction, busy, error }) {
  const local = /^https?:\/\/(localhost|127\.0\.0\.1)/.test(joinUrl);
  const insecure = joinUrl.startsWith('http://');
  return (
    <Frame session={session} joinUrl={joinUrl}>
      <main className="grid min-h-0 flex-1 grid-cols-2 gap-10 px-8 pb-8">
        <section className="flex flex-col justify-center">
          <p className="text-lg text-white/70">Students scan the code, tap Join, and wait.</p>
          <p className="mt-8 font-display text-8xl font-semibold tabular-nums leading-none">{session.participant_count}</p>
          <p className="mt-2 text-2xl text-white/75">
            {session.participant_count === 1 ? 'student has joined' : 'students have joined'}
          </p>
          <div className="mt-8">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/45">Join code</p>
            <p className="font-mono text-6xl font-semibold tracking-[0.28em]">{formatCode(session.code)}</p>
          </div>
          <button
            type="button"
            className="mt-8 w-fit rounded-2xl bg-rust px-8 py-4 text-xl font-semibold text-white disabled:opacity-60"
            onClick={() => onAction('start')}
            disabled={busy}
          >
            Start report A
          </button>
          {error ? <p className="mt-4 text-rust">{error}</p> : null}
          {local ? (
            <p className="mt-6 max-w-xl text-sm leading-relaxed text-[#ffd7a8]">
              This QR code points at this computer. Deploy the app, open the public HTTPS address on this laptop, and create the session there so phones can join.
            </p>
          ) : null}
          {insecure && !local ? (
            <p className="mt-6 max-w-xl text-sm leading-relaxed text-[#ffd7a8]">
              This address is not HTTPS. Phones often refuse that QR code. Create the session on the deployed HTTPS site.
            </p>
          ) : null}
        </section>
        <section className="flex flex-col items-center justify-center">
          <JoinQr value={joinUrl} size={420} />
          <p className="mt-4 max-w-md break-all text-center text-sm text-white/55">{joinUrl}</p>
          <CopyLink url={joinUrl} />
        </section>
      </main>
    </Frame>
  );
}

function CopyLink({ url }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="mt-3 text-sm font-semibold text-white/80 underline decoration-white/30 underline-offset-4"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? 'Link copied' : 'Copy join link'}
    </button>
  );
}

function LiveSession({ session, votes, joinUrl, onAction, busy, error }) {
  const report = reportById(session.round);
  const reveal = session.phase === 'revealed';
  const ai = showsAiClaim(session.phase, session.round);
  const votingOpen = session.phase === 'voting' || session.phase === 'ai_voting';
  const showClassification = session.phase === 'closed' || (reveal && session.round !== 'D');
  const showAiResults = session.phase === 'ai_closed' || (reveal && session.round === 'D');

  return (
    <Frame session={session} joinUrl={joinUrl}>
      <main className="grid min-h-0 flex-1 grid-cols-5 content-start gap-5 overflow-auto px-8 pb-4">
        <section className="col-span-3 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <ReportCard {...baseline} tone="tide" large />
            {report ? (
              <ReportCard
                {...report}
                tone="rust"
                large
                highlight={report.highlight}
                active={reveal && report.id === 'D'}
              />
            ) : null}
          </div>
          {ai ? <ClaimCard revealed={reveal} /> : null}
        </section>
        <aside className="col-span-2 self-start rounded-3xl bg-white/5 p-5">
          {votingOpen ? <OpenCount session={session} ai={session.phase === 'ai_voting'} /> : null}
          {session.phase === 'staged' ? (
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-rust">On the projector</p>
              <p className="mt-3 font-display text-4xl font-semibold leading-tight">Read this pair, then open voting.</p>
            </div>
          ) : null}
          {showClassification && report ? (
            <ResultBlock
              title="What the room would do"
              items={choiceBars(votes, report.id)}
              suggestedId={reveal ? report.answer : null}
              clueRound={report.id}
              votes={votes}
              explanation={reveal ? report.explanation : null}
              answerLabel={reveal ? choiceLabel(report.answer) : null}
              waiting={session.submission_count > 0 && choiceBars(votes, report.id).every((item) => item.count === 0)}
            />
          ) : null}
          {showAiResults ? (
            <div className="space-y-5">
              {reveal ? (
                <>
                  <AnswerCard label={choiceLabel(report.answer)} text={report.explanation} />
                  <AnswerCard
                    kicker="Location claim"
                    label="Unsupported"
                    text={aiChallenge.explanation}
                    tone="gold"
                  />
                </>
              ) : null}
              <div>
                <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.16em] text-white/55">Location claim votes</h2>
                <VoteBars
                  items={choiceBars(votes, 'ai')}
                  waiting={session.submission_count > 0 && choiceBars(votes, 'ai').every((item) => item.count === 0)}
                />
              </div>
            </div>
          ) : null}
        </aside>
      </main>
      <Controls session={session} onAction={onAction} busy={busy} error={error} />
    </Frame>
  );
}

function choiceLabel(id) {
  const reportActions = {
    new: 'New incident',
    duplicate: 'Possible duplicate',
    update: 'Update',
    review: 'Needs review',
  };
  return reportActions[id] || id;
}

function ClaimCard({ revealed }) {
  return (
    <div className={`rounded-2xl px-5 py-4 ${revealed ? 'bg-[#ffe08a] text-ink' : 'bg-white text-ink'}`}>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-rust">{aiChallenge.label}</p>
      <p className="mt-1 font-display text-3xl font-semibold leading-tight">“{aiChallenge.claim}”</p>
      {revealed ? <p className="mt-2 text-lg font-semibold">Unsupported. {aiChallenge.explanation}</p> : null}
    </div>
  );
}

function OpenCount({ session, ai }) {
  return (
    <div aria-live="polite">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-rust">{ai ? 'AI votes in' : 'Votes in'}</p>
      <p className="mt-3 font-display text-8xl font-semibold tabular-nums leading-none">{session.submission_count}</p>
      <p className="mt-3 text-3xl text-white/75">
        of <span className="tabular-nums text-paper">{session.participant_count}</span>
      </p>
      <p className="mt-2 text-lg text-white/50">The choices stay hidden until you close voting.</p>
    </div>
  );
}

function ResultBlock({ title, items, suggestedId, clueRound, votes, explanation, answerLabel, waiting }) {
  return (
    <div className="space-y-5">
      {answerLabel ? <AnswerCard label={answerLabel} text={explanation} /> : null}
      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.16em] text-white/55">{title}</h2>
        <VoteBars items={items} suggestedId={suggestedId} waiting={waiting} />
      </div>
      <ClueCallout votes={votes} round={clueRound} />
    </div>
  );
}

function VoteBars({ items, suggestedId = null, waiting = false }) {
  if (waiting) return <p className="text-lg text-white/70">Counting the votes…</p>;
  return <BarList items={items} suggestedId={suggestedId} light />;
}

function AnswerCard({ kicker = 'Suggested answer', label, text, tone = 'paper' }) {
  const gold = tone === 'gold';
  return (
    <div className={`rounded-2xl p-4 ${gold ? 'bg-[#ffe08a] text-ink' : 'bg-card text-ink'}`}>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-rust">{kicker}</p>
      <p className="mt-1 font-display text-4xl font-semibold leading-none">{label}</p>
      <p className="mt-2 text-lg leading-snug">{text}</p>
    </div>
  );
}

function ClueCallout({ votes, round }) {
  const { clues, count } = topClues(votes, round);
  return (
    <div className="rounded-2xl bg-white/10 p-4">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/50">Most selected clue</p>
      {count === 0 ? (
        <p className="mt-2 text-lg">No clue was selected.</p>
      ) : clues.length === 1 ? (
        <>
          <p className="mt-2 text-2xl font-semibold leading-snug">{clues[0]}</p>
          <p className="mt-1 text-sm text-white/60 tabular-nums">{count} selected this</p>
        </>
      ) : (
        <>
          <p className="mt-2 text-xl font-semibold leading-snug">{clues.join(' · ')}</p>
          <p className="mt-1 text-sm text-white/60 tabular-nums">Tie, {count} each</p>
        </>
      )}
    </div>
  );
}

function Controls({ session, onAction, busy, error }) {
  const can = availableActions(session);
  const buttons = [
    { id: 'open', label: 'Open voting', enabled: can.open, action: 'open' },
    { id: 'close', label: 'Close voting', enabled: can.close, action: 'close' },
    { id: 'reveal', label: 'Reveal explanation', enabled: can.reveal, action: 'reveal' },
    {
      id: 'next',
      label: session.round === 'D' && session.phase === 'revealed' ? 'Class summary' : 'Next report',
      enabled: can.next,
      action: 'next',
    },
  ];

  return (
    <footer className="shrink-0 px-8 pb-5 pt-3">
      {can.openAi ? (
        <button
          type="button"
          className="mb-3 w-full rounded-2xl bg-rust px-5 py-4 text-xl font-semibold text-white disabled:opacity-60"
          onClick={() => onAction('open_ai')}
          disabled={busy}
        >
          Open AI vote
        </button>
      ) : null}
      <div className="grid grid-cols-4 gap-3">
        {buttons.map((button) => (
          <button
            key={button.id}
            type="button"
            className={`host-control ${button.enabled ? 'host-control-live' : 'host-control-idle'}`}
            onClick={() => onAction(button.action)}
            disabled={!button.enabled || busy}
          >
            {button.label}
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between gap-4 text-sm">
        <p className="text-white/55">{paceHint(session)}</p>
        {error ? <p className="text-[#ffb4a2]">{error}</p> : null}
      </div>
    </footer>
  );
}

function Summary({ session, votes }) {
  const division = mostDivided(votes);
  const ai = aiSpotRate(votes);
  const dividedIds = new Set(division.reports.map((report) => report.id));
  return (
    <Frame session={session}>
      <main className="min-h-0 flex-1 overflow-auto px-8 pb-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {reports.map((report) => (
            <article
              key={report.id}
              className={`rounded-2xl bg-card p-4 text-ink ${dividedIds.has(report.id) ? 'ring-2 ring-rust' : ''}`}
            >
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <h2 className="font-display text-2xl font-semibold">{report.kicker}</h2>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-rust">Published {report.published}</p>
              </div>
              <BarList items={choiceBars(votes, report.id)} suggestedId={report.answer} compact />
            </article>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <article className="rounded-2xl bg-card p-5 text-ink">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-rust">Most divided vote</p>
            <p className="mt-2 font-display text-4xl font-semibold leading-tight">{divisionHeadline(division)}</p>
            <p className="mt-2 text-lg leading-snug text-navy/70">{divisionDetail(division)}</p>
          </article>
          <article className="rounded-2xl bg-[#ffe08a] p-5 text-ink">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-rust">Unsupported AI claim</p>
            <p className="mt-2 font-display text-6xl font-semibold leading-none tabular-nums">
              {ai.percent === null ? '—' : `${ai.percent}%`}
            </p>
            <p className="mt-3 text-lg leading-snug">
              {ai.total === 0
                ? 'No one voted on the location claim.'
                : `${ai.spotted} of ${ai.total} marked “both incidents happened in Rotterdam” as unsupported.`}
            </p>
          </article>
        </div>
      </main>
    </Frame>
  );
}

function divisionHeadline(division) {
  if (division.kind === 'none') return 'No classification votes';
  if (division.kind === 'unanimous') return 'No split vote';
  if (division.reports.length === 1) return `${division.reports[0].kicker} was the most divided`;
  return `${division.reports.map((report) => report.kicker).join(' and ')} were equally divided`;
}

function divisionDetail(division) {
  if (division.kind === 'none') return 'The room did not cast classification votes.';
  if (division.kind === 'unanimous') return 'Every report that received votes had everyone on the same choice.';
  if (division.reports.length === 1) return 'Votes spread more evenly here than on the other reports.';
  return 'These reports shared the most even spread of votes.';
}
