import { actionIds, actions, aiChallenge, reports } from './content.js';

export function percents(counts) {
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (total === 0) return counts.map(() => 0);
  const raw = counts.map((count) => (count / total) * 100);
  const floors = raw.map((value) => Math.floor(value));
  let left = 100 - floors.reduce((sum, value) => sum + value, 0);
  const order = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (let i = 0; i < left; i += 1) floors[order[i].index] += 1;
  return floors;
}

export function entropy(counts) {
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (total === 0) return 0;
  return counts.reduce((sum, count) => {
    if (count === 0) return sum;
    const p = count / total;
    return sum - p * Math.log2(p);
  }, 0);
}

export function tally(votes, round, ids = actionIds) {
  return ids.map((id) => votes.filter((vote) => vote.round === round && vote.choice === id).length);
}

export function choiceBars(votes, round) {
  const source = round === 'ai' ? aiChallenge.choices : actions;
  const counts = tally(votes, round, source.map((item) => item.id));
  const shares = percents(counts);
  return source.map((item, index) => ({
    id: item.id,
    label: item.label,
    color: item.color,
    count: counts[index],
    percent: shares[index],
  }));
}

export function topClues(votes, round) {
  const counts = new Map();
  for (const vote of votes) {
    if (vote.round !== round || !vote.clue) continue;
    counts.set(vote.clue, (counts.get(vote.clue) ?? 0) + 1);
  }
  let best = 0;
  for (const count of counts.values()) best = Math.max(best, count);
  const clues = [...counts.entries()].filter(([, count]) => count === best).map(([clue]) => clue);
  return { clues, count: best };
}

export function mostDivided(votes) {
  const scored = reports.map((report) => {
    const counts = tally(votes, report.id);
    const total = counts.reduce((sum, count) => sum + count, 0);
    return {
      id: report.id,
      kicker: report.kicker,
      total,
      entropy: total ? entropy(counts) : 0,
    };
  });
  const active = scored.filter((report) => report.total > 0);
  if (active.length === 0) return { kind: 'none', reports: [] };
  const max = Math.max(...active.map((report) => report.entropy));
  if (max === 0) return { kind: 'unanimous', reports: [] };
  return {
    kind: 'split',
    reports: active.filter((report) => Math.abs(report.entropy - max) < 1e-9),
  };
}

export function aiSpotRate(votes) {
  const aiVotes = votes.filter((vote) => vote.round === 'ai');
  const spotted = aiVotes.filter((vote) => vote.choice === 'unsupported').length;
  return {
    spotted,
    total: aiVotes.length,
    percent: aiVotes.length === 0 ? null : Math.round((spotted / aiVotes.length) * 100),
  };
}

export function availableActions(session) {
  if (!session) {
    return { start: false, open: false, close: false, reveal: false, next: false, openAi: false };
  }
  return {
    start: session.phase === 'lobby',
    open: session.phase === 'staged',
    close: session.phase === 'voting' || session.phase === 'ai_voting',
    reveal: (session.phase === 'closed' && session.round !== 'D') || session.phase === 'ai_closed',
    next: session.phase === 'revealed',
    openAi: session.phase === 'closed' && session.round === 'D',
  };
}

export function paceHint(session) {
  if (!session) return '';
  if (session.phase === 'staged') return 'Read both reports with the room, then open voting.';
  if (session.phase === 'voting') return 'Voting is open. Phones can answer, and this screen shows only the count.';
  if (session.phase === 'closed' && session.round === 'D') {
    return 'Launch the AI challenge before you reveal the explanation for D.';
  }
  if (session.phase === 'closed') return 'Discuss the chart, then reveal the suggested answer.';
  if (session.phase === 'ai_voting') return 'The AI vote is open. The split stays hidden until you close it.';
  if (session.phase === 'ai_closed') return 'Reveal the explanation for D and the location claim.';
  if (session.phase === 'revealed' && session.round === 'D') return 'Move to the class summary when you are ready.';
  if (session.phase === 'revealed') return 'Move to the next report when you are ready.';
  return '';
}

export function voteRoundFor(session) {
  if (!session) return null;
  if (session.phase === 'ai_voting' || session.phase === 'ai_closed') return 'ai';
  if (session.phase === 'voting' || session.phase === 'closed') return session.round;
  return null;
}

export function studentMode({ phase, joined, voted }) {
  if (!joined) return 'join';
  if (phase === 'lobby') return 'waiting';
  if (phase === 'summary') return 'summary';
  if (phase === 'revealed') return 'revealed';
  if (phase === 'staged') return 'staged';
  if (phase === 'voting') return voted ? 'received' : 'voting';
  if (phase === 'closed') return 'shut';
  if (phase === 'ai_voting') return voted ? 'received' : 'ai';
  if (phase === 'ai_closed') return 'shut';
  return 'waiting';
}

export function formatCode(code) {
  return String(code || '').split('').join(' ');
}

export function roundTitle(session) {
  if (!session || session.phase === 'lobby') return 'Waiting for the room';
  if (session.phase === 'summary') return 'Class summary';
  if (session.phase === 'ai_voting' || session.phase === 'ai_closed') return 'AI challenge';
  if (session.phase === 'revealed' && session.round === 'D') return 'Report D · explanation';
  const report = reports.find((item) => item.id === session.round);
  return report ? report.kicker : 'Same Incident?';
}

export function statusLabel(phase) {
  switch (phase) {
    case 'lobby':
      return 'Lobby';
    case 'staged':
      return 'Ready to vote';
    case 'voting':
      return 'Voting open';
    case 'closed':
      return 'Voting closed';
    case 'ai_voting':
      return 'AI vote open';
    case 'ai_closed':
      return 'AI vote closed';
    case 'revealed':
      return 'Explanation';
    case 'summary':
      return 'Summary';
    default:
      return phase;
  }
}
