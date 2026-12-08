export const baseline = {
  kicker: 'Baseline',
  published: '10 Nov',
  text: 'Northhaven Logistics in Rotterdam reported that ransomware on 9 Nov disrupted cargo booking. Recovery was underway.',
};

export const reports = [
  {
    id: 'A',
    kicker: 'Report A',
    published: '11 Nov',
    text: 'Northhaven confirms the 9 Nov Rotterdam ransomware attack disrupted cargo booking.',
    clues: ['Same attack and impact', 'Later publication date', 'Recovery completed'],
    answer: 'duplicate',
    explanation: 'It repeats the same event without adding meaningful information.',
  },
  {
    id: 'B',
    kicker: 'Report B',
    published: '13 Nov',
    text: 'Northhaven says cargo booking has been restored following its 9 Nov ransomware attack.',
    clues: ['Booking has been restored', 'Same organisation', 'Later publication date'],
    answer: 'update',
    explanation: 'Restored booking changes what we know about the impact.',
  },
  {
    id: 'C',
    kicker: 'Report C',
    published: '12 Nov',
    text: 'Baltic Meridian Shipping in Hamburg reports unauthorised access on 12 Nov affecting internal email.',
    clues: [
      'Different organisation and incident details',
      'Both involve shipping',
      'Both appeared in November',
    ],
    answer: 'new',
    explanation:
      'The organisation, location, event and affected system distinguish it from the baseline.',
  },
  {
    id: 'D',
    kicker: 'Report D',
    published: '14 Nov',
    text: 'An unnamed Dutch port operator reports IT disruption earlier this month. The cause and exact incident date are unconfirmed.',
    clues: [
      'Operator and exact date are unknown',
      'Both are in the Netherlands',
      'Both mention disruption',
    ],
    answer: 'review',
    explanation:
      'There is too little evidence to link the reports or confidently declare a separate event.',
    highlight: 'unnamed Dutch port operator',
  },
];

export const actions = [
  { id: 'new', label: 'New incident', color: '#0E7C75' },
  { id: 'duplicate', label: 'Possible duplicate', color: '#E15A2B' },
  { id: 'update', label: 'Update', color: '#2A6496' },
  { id: 'review', label: 'Needs review', color: '#C4892A' },
];

export const aiChallenge = {
  label: 'Simulated AI claim',
  claim: 'Possible duplicate. Both incidents happened in Rotterdam.',
  prompt: 'Is the location claim supported?',
  choices: [
    { id: 'supported', label: 'Supported', color: '#2A6496' },
    { id: 'unsupported', label: 'Unsupported', color: '#E15A2B' },
  ],
  answer: 'unsupported',
  explanation: 'Report D never identifies a city.',
  highlight: 'unnamed Dutch port operator',
};

export const actionIds = actions.map((action) => action.id);

export function reportById(id) {
  return reports.find((report) => report.id === id) ?? null;
}

export function actionById(id) {
  return actions.find((action) => action.id === id) ?? aiChallenge.choices.find((choice) => choice.id === id) ?? null;
}

export function showsAiClaim(phase, round) {
  return phase === 'ai_voting' || phase === 'ai_closed' || (phase === 'revealed' && round === 'D');
}
