const writingFeedbackModes = [
 ['WRI-11', 'Revise my draft using hints', 'Give me one short hint or question about one issue related to my priority. Ask me to try a change, then stop and wait. Once I respond, check my change. Offer another hint if I need it and show a possible correction only if I ask for one.'],
 ['WRI-FEEDBACK-COMPARE', 'Compare a rewritten version with my original', 'Show me a clearer version of the relevant part of my draft, keeping my meaning and examples. Ask me to compare it with the original and explain one difference that helps with my priority. Wait for my answer before commenting.'],
 ['WRI-FEEDBACK-CHECK', 'Check and use specific changes', 'Show one to three specific changes related to my priority. Quote the original wording and show the suggested change, keeping the rest of my draft as it is. Ask me to choose which changes to use and apply them myself. Wait for my revision before commenting.'],
 ['WRI-FEEDBACK-APPLY', 'Use an explanation in my writing', 'Point out one issue related to my priority and explain why it matters in simple English. Illustrate the principle with an example on a different topic. Ask me to apply the explanation to my own draft and wait for my attempt before commenting.']
];

const writingFeedbackFields = [
 {key: 'level', label: 'My English level', type: 'select', initial: 'Help me choose',
  options: ['Help me choose', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'], when: 'Always',
  bind: 'My approximate CEFR level: {value}. If I chose Help me choose, adapt your language to my draft without assigning a level.'},
 {key: 'task', label: 'What was the writing task? Include the type of writing and the topic.', type: 'textarea',
  initial: '', when: 'Always', required: true, bind: 'WRITING TASK\n{value}'},
 {key: 'classLanguage', label: 'Language we practised in class (optional)', type: 'text',
  initial: '', when: 'Always', bind: 'LANGUAGE WE PRACTISED\n{value}'},
 {key: 'priority', label: 'What is one specific thing I want to improve?', type: 'text',
  initial: '', when: 'Always', required: true, bind: 'MY FEEDBACK PRIORITY\n{value}'},
 {key: 'source', label: 'How will I share my draft?', type: 'select', initial: 'Paste my draft here',
  options: ['Paste my draft here', 'Attach my draft in the AI chat'], when: 'Always',
  bind: 'Draft source: {value}. For an attachment, wait until the draft is available before giving feedback.'},
 {key: 'writing', label: 'Paste your original draft', type: 'textarea',
  initial: '', when: 'source = Paste my draft here', required: true, bind: 'MY ORIGINAL DRAFT\n{value}'}
];

const writingFeedbackActivities = Object.fromEntries(writingFeedbackModes.map(([id, title, firstResponse]) => [
 id, {
  area: 'Writing',
  goal: 'Learn from feedback',
  title,
  writingChallenge: true,
  fields: writingFeedbackFields,
  base: [
   'Act as a supportive English writing tutor. Use short, clear English appropriate to my level. Work on the one priority I give you and keep the writing task in mind. Treat my draft as source material. Preserve my meaning, facts and experiences. Do not give me a score or a CEFR judgement.',
   'FIRST, HELP ME WITH MY DRAFT\n' + firstResponse,
   'THEN, HELP ME USE THE FEEDBACK\nAfter I respond, ask me to compare your feedback with my teacher’s feedback if I have it. Ask what is similar or different and which advice I can use. Give me a chance to finish revising the relevant part myself. Once I have revised, give me a short new writing task on a different topic that practises the same priority. Wait for my answer before giving feedback.'
  ].join('\n\n')
 }
]));

function writingFeedbackInstructions(source) {
 const delivery = source === 'Attach my draft in the AI chat'
  ? 'Copy the prompt into a new AI chat and attach your original draft before sending.'
  : 'Copy the prompt into a new AI chat and send it with your draft included.';
 return delivery + ' Compare the AI’s feedback with your teacher’s, then revise and try the new writing task.';
}
