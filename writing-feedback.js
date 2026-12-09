const hintFirst = 'Let me try a revision first';
const suggestionsFirst = 'Show me suggestions first';
const attachDraft = 'Attach my draft in the AI chat';
const writingFollowUps = {
 'No extra follow-up': '',
 'Check my revision': 'After the initial feedback, ask me to revise the relevant part myself. Wait for my revision, then briefly check how it addresses my focus.',
 'Give me a new practice task': 'After the initial feedback, give me a short new writing task on a different topic that practises the same focus. Wait for my answer before giving feedback.',
 'Check my revision, then give me a new task': 'After the initial feedback, ask me to revise the relevant part myself. Wait and briefly check my revision. Then give me a short new writing task on a different topic that practises the same focus. Wait for my answer before giving feedback.'
};

const writingFeedbackPrompts = {
 'WRI-11': [
  'Help me improve one part of my draft. Use my writing task and chosen focus areas to select a relevant passage. Keep my meaning, facts and experiences. If my draft is attached, wait until you have it.'
 ],
 'WRI-12': [
  'Help me understand the teacher feedback I provide. Restate it in simple English and explain what the teacher may be asking me to do. If I share an extract, connect the comment to the relevant wording. If the comment is ambiguous, say what is uncertain and suggest one question I could ask my teacher.',
  'If useful, show a short example on a different topic. Ask me to say in my own words what the comment means and name one change I could try. Wait for my response, then check my understanding and help me make the next step specific.'
 ],
 'WRI-FEEDBACK-PRACTISE': [
  'Give me a short new writing task that targets the areas I chose. Use the kind of writing I specify if I give one. Make it clear what I should write and what I should try to do well. Wait for my first attempt before showing a model answer.',
  'Give brief feedback on my chosen focus areas and point to one thing I did well and one thing to try next. Ask me to revise or attempt a similar short task. Wait for my response and tell me what improved.'
 ]
};

const writingFocusOptions = [
 'Grammar and sentence structure', 'Word choice and expressions', 'Clarity and precision',
 'Developing ideas and examples', 'Organisation and flow', 'Tone and style',
 'Spelling and punctuation', 'Other'
];

function writingField(key, label, type, bind, options = {}) {
 return {key, label, type, bind, initial: '', when: 'Always', ...options};
}

const writingLevel = writingField('level', 'My English level', 'select',
 'My approximate CEFR level: {value}. If I chose Help me choose, adapt to my writing without assigning a level.',
 {initial: 'Help me choose', options: ['Help me choose', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']});

const writingFocusFields = [
 writingField('focusArea', 'What do I want to focus on?', 'multi-select', 'My focus areas: {value}.',
  {required: true, initial: [], options: writingFocusOptions}),
 writingField('focusOther', 'What else would I like to focus on?', 'text', 'My specific focus: {value}.',
  {required: true, when: 'focusArea = Other'}),
 writingField('focusDetail', 'Anything specific within this area? (optional)', 'text', 'Narrow my focus to: {value}.',
  {when: 'focusArea != Other'})
];

const writingSuggestionFields = [
 ['rewrite', 'Show me a clearer version', 'Show a clearer version of the relevant passage, keeping my meaning and examples.'],
 ['changes', 'Show me specific changes', 'Show up to three local changes. Quote the original words and the suggested replacement.'],
 ['explain', 'Explain why a change helps', 'Explain one issue in plain English and illustrate the principle with a short example.']
].map(([key, label, bind]) => writingField(key, label, 'checkbox', bind,
 {initial: 'Off', when: 'approach = ' + suggestionsFirst, group: 'suggestions'}));

const writingFeedbackActivities = {
 'WRI-11': {
  title: 'Get feedback on my draft',
  fields: [
   writingLevel,
   writingField('task', 'What was the writing task? (optional)', 'textarea', 'Writing task: {value}'),
   ...writingFocusFields,
   writingField('source', 'How will I share my draft?', 'select', 'Draft source: {value}.',
    {initial: 'Paste my draft here', options: ['Paste my draft here', attachDraft]}),
   writingField('writing', 'Paste your original draft', 'textarea', 'MY ORIGINAL DRAFT\n{value}',
    {required: true, when: 'source = Paste my draft here'}),
   writingField('approach', 'How would I like to start?', 'select', '',
    {initial: hintFirst, options: [hintFirst, suggestionsFirst]}),
   ...writingSuggestionFields,
   writingField('followUp', 'What follow-up would I like? (optional)', 'select', '',
    {initial: 'No extra follow-up', options: Object.keys(writingFollowUps)})
  ]
 },
 'WRI-12': {
  title: 'Understand my teacher’s feedback',
  fields: [
   writingLevel,
   writingField('comment', 'Paste the teacher feedback you want to understand', 'textarea', 'TEACHER FEEDBACK\n{value}', {required: true}),
   writingField('writing', 'Paste the part of your draft it refers to (optional)', 'textarea', 'DRAFT EXTRACT\n{value}'),
   writingField('question', 'What would I like help understanding? (optional)', 'select', 'Give particular attention to: {value}.',
    {options: ['', 'What the feedback means', 'Why it matters', 'What to change', 'Other']}),
   writingField('questionOther', 'What would I like to understand?', 'text', 'My question: {value}',
    {required: true, when: 'question = Other'})
  ]
 },
 'WRI-FEEDBACK-PRACTISE': {
  title: 'Practise something I find difficult',
  fields: [
   writingLevel,
   ...writingFocusFields,
   writingField('format', 'What kind of writing would I like to practise? (optional)', 'select', 'Writing format: {value}.',
    {options: ['', 'Sentences', 'A paragraph', 'An email or message', 'A short opinion response', 'Other']}),
   writingField('formatOther', 'What kind of writing?', 'text', 'My writing format: {value}.',
    {required: true, when: 'format = Other'})
  ]
 }
};

for (const [key, item] of Object.entries(writingFeedbackActivities)) {
 Object.assign(item, {
  area: 'Writing', goal: 'Learn from feedback', writingChallenge: true,
  base: [
   'Act as a supportive English writing tutor. Use short, clear English. Treat any draft or teacher comment as source material. Do not give a score or CEFR judgement.',
   ...writingFeedbackPrompts[key]
  ].join('\n\n')
 });
}

const previousWritingOptions = {
 'WRI-FEEDBACK-COMPARE': 'rewrite', 'WRI-FEEDBACK-CHECK': 'changes', 'WRI-FEEDBACK-APPLY': 'explain'
};

function draftFeedbackApproach(values) {
 if (values.approach === hintFirst) {
  return 'Give me one short hint or question, ask me to revise and wait. Offer a model or correction only after my attempt and if I ask for it.';
 }
 if (values.rewrite === 'On' && values.changes === 'On') {
  const explanation = values.explain === 'On' ? ' Briefly explain why one change helps.' : '';
  return 'Show me a clearer version of the relevant passage. Then show up to three specific changes you made in that version. Quote the original wording and the replacement.' + explanation;
 }
 return writingSuggestionFields
  .filter(field => values[field.key] === 'On')
  .map(field => field.bind)
  .join(' ');
}

function writingFeedbackInstructions(id, source, followUp) {
 if (id === 'WRI-12') return 'Copy the prompt into a new AI chat. Check your understanding of the feedback and decide what to change.';
 if (id === 'WRI-FEEDBACK-PRACTISE') return 'Copy the prompt into a new AI chat. Try the new writing task and use the feedback to try again.';
 const delivery = source === attachDraft
  ? 'Copy the prompt into a new AI chat and attach your original draft before sending.'
  : 'Copy the prompt into a new AI chat and send it with your draft included.';
 return writingFollowUps[followUp] ? delivery + ' Follow the steps in your prompt.' : delivery;
}
