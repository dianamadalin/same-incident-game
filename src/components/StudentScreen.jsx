import { useEffect, useRef } from 'react';
import { actionById, actions, aiChallenge, baseline, reportById, showsAiClaim } from '../lib/content.js';
import { formatCode } from '../lib/game.js';
import { ReportCard } from './ReportCard.jsx';

export function StudentScreen({
  code,
  phase,
  round,
  mode,
  saved,
  step,
  choice,
  clue,
  onJoin,
  onChoice,
  onClue,
  onBack,
  onSubmit,
  joining,
  submitting,
  notice,
}) {
  const questionRef = useRef(null);
  const report = reportById(round);
  const reveal = mode === 'revealed';
  const showReports = ['staged', 'voting', 'ai', 'received', 'shut', 'revealed'].includes(mode);

  useEffect(() => {
    if (step === 'clue' || mode === 'ai') {
      questionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [step, mode]);

  return (
    <div className="mx-auto min-h-dvh w-full max-w-md px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
      <header className="mb-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-tide">Maritime cyber workshop</p>
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="font-display text-3xl font-semibold italic leading-none">Same Incident?</h1>
          {code ? <p className="font-mono text-sm tracking-[0.18em] text-navy/60">{formatCode(code)}</p> : null}
        </div>
      </header>

      {mode === 'loading' ? <Status title="Opening the room…" /> : null}
      {mode === 'missing' ? (
        <Status title="That code doesn’t match a session." detail={notice || 'Check the code on the projector and try again.'} />
      ) : null}
      {mode === 'join' ? (
        <section className="mt-10">
          <h2 className="font-display text-4xl font-semibold leading-tight">Join this room</h2>
          <p className="mt-3 text-lg leading-snug text-navy/70">No name needed. You’ll wait here until the host starts.</p>
          <button
            type="button"
            className="mt-8 min-h-16 w-full rounded-2xl bg-navy px-4 text-xl font-semibold text-paper disabled:opacity-60"
            onClick={onJoin}
            disabled={joining}
          >
            {joining ? 'Joining…' : 'Join'}
          </button>
          {notice ? <p className="mt-4 text-sm text-rust">{notice}</p> : null}
        </section>
      ) : null}
      {mode === 'waiting' ? (
        <Status title="You’re in." detail="Waiting for the host." live />
      ) : null}
      {mode === 'summary' ? (
        <Status title="That’s the end." detail="Look at the main screen for the class summary." />
      ) : null}

      {showReports && report ? (
        <div className="space-y-3">
          <ReportCard {...baseline} />
          <ReportCard
            kicker={report.kicker}
            published={report.published}
            text={report.text}
            highlight={report.highlight}
            active={reveal && report.id === 'D'}
            tone="rust"
          />
        </div>
      ) : null}

      {mode === 'staged' ? <Status title="Voting is not open yet." detail="Read the two reports and wait for the host." /> : null}

      {mode === 'voting' && report ? (
        <div ref={questionRef} className="mt-5 scroll-mt-4">
          {step === 'action' ? (
            <fieldset>
              <legend className="mb-3 text-xl font-semibold leading-snug">What would you do with this report?</legend>
              <div className="space-y-2.5">
                {actions.map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    className="choice"
                    aria-pressed={choice === action.id}
                    onClick={() => onChoice(action.id)}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : (
            <ClueStep
              report={report}
              choice={choice}
              clue={clue}
              onClue={onClue}
              onBack={onBack}
              onSubmit={onSubmit}
              submitting={submitting}
            />
          )}
          {notice ? <p className="mt-3 text-sm text-rust">{notice}</p> : null}
        </div>
      ) : null}

      {mode === 'ai' ? (
        <div ref={questionRef} className="mt-5 scroll-mt-4">
          <AiPrompt choice={choice} onChoice={onChoice} onSubmit={onSubmit} submitting={submitting} revealed={false} />
          {notice ? <p className="mt-3 text-sm text-rust">{notice}</p> : null}
        </div>
      ) : null}

      {mode === 'received' ? (
        <Confirmation
          saved={saved}
          ai={phase === 'ai_voting' || phase === 'ai_closed'}
        />
      ) : null}

      {mode === 'shut' ? (
        <Status
          title={saved ? 'Vote received.' : 'Voting is closed.'}
          detail={saved ? 'Wait for the host.' : 'The host has closed this vote.'}
          live
        />
      ) : null}

      {mode === 'revealed' && report ? (
        <div className="mt-5 space-y-3">
          <div className="rounded-2xl bg-navy p-4 text-paper">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#ffb498]">Suggested answer</p>
            <p className="mt-1 font-display text-3xl font-semibold">{actionById(report.answer)?.label}</p>
            <p className="mt-2 text-base leading-snug">{report.explanation}</p>
          </div>
          {showsAiClaim(phase, round) ? (
            <AiPrompt revealed choice={aiChallenge.answer} />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function ClueStep({ report, choice, clue, onClue, onBack, onSubmit, submitting }) {
  const picked = actionById(choice);
  return (
    <div>
      <button type="button" className="text-sm font-semibold text-tide underline decoration-tide/40 underline-offset-4" onClick={onBack}>
        Change: {picked?.label}
      </button>
      <fieldset className="mt-3">
        <legend className="mb-3 text-xl font-semibold leading-snug">Which clue made you decide?</legend>
        <div className="space-y-2.5">
          {report.clues.map((item) => (
            <button key={item} type="button" className="choice" aria-pressed={clue === item} onClick={() => onClue(item)}>
              {item}
            </button>
          ))}
        </div>
      </fieldset>
      {clue ? (
        <button
          type="button"
          className="mt-3 min-h-16 w-full rounded-2xl bg-rust px-4 text-xl font-semibold text-white disabled:opacity-60"
          onClick={onSubmit}
          disabled={submitting}
        >
          {submitting ? 'Sending…' : 'Submit'}
        </button>
      ) : null}
    </div>
  );
}

function AiPrompt({ choice, onChoice, onSubmit, submitting, revealed }) {
  return (
    <div className={`rounded-2xl p-4 ${revealed ? 'bg-[#ffe08a] text-ink' : 'bg-white text-ink shadow-sheet'}`}>
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-rust">{aiChallenge.label}</p>
      <p className="mt-2 font-display text-2xl font-semibold leading-snug">“{aiChallenge.claim}”</p>
      {revealed ? (
        <p className="mt-3 text-base font-semibold leading-snug">Unsupported. {aiChallenge.explanation}</p>
      ) : (
        <>
          <p className="mb-3 mt-4 text-lg font-semibold">{aiChallenge.prompt}</p>
          <div className="space-y-2.5">
            {aiChallenge.choices.map((item) => (
              <button
                key={item.id}
                type="button"
                className="choice"
                aria-pressed={choice === item.id}
                onClick={() => onChoice(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          {choice ? (
            <button
              type="button"
              className="mt-3 min-h-16 w-full rounded-2xl bg-rust px-4 text-xl font-semibold text-white disabled:opacity-60"
              onClick={onSubmit}
              disabled={submitting}
            >
              {submitting ? 'Sending…' : 'Submit'}
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}

function Confirmation({ saved, ai }) {
  const label = saved ? actionById(saved.choice)?.label : null;
  return (
    <div className="mt-5 rounded-2xl bg-navy p-5 text-paper" aria-live="polite">
      <p className="font-display text-4xl font-semibold">Vote received</p>
      {label ? <p className="mt-3 text-lg">You chose {label}.</p> : null}
      {saved?.clue ? <p className="mt-1 text-base text-white/75">Clue: {saved.clue}</p> : null}
      <p className="mt-3 text-base text-white/70">{ai ? 'Wait for the host to close this vote.' : 'Wait for the next step.'}</p>
    </div>
  );
}

function Status({ title, detail, live = false }) {
  return (
    <div className="mt-8" aria-live={live ? 'polite' : undefined}>
      <h2 className="font-display text-4xl font-semibold leading-tight">{title}</h2>
      {detail ? <p className="mt-3 text-lg leading-snug text-navy/70">{detail}</p> : null}
    </div>
  );
}
