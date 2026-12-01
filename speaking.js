const speakingPartner = {
 id: 'SPE-PARTNER',
 area: 'Speaking',
 goal: 'Practise with a speaking partner',
 title: 'Build your speaking partner',
 launch: 'Copy your prompt into an AI chat that supports voice conversations. Turn on voice mode and speak your answers aloud.',
 fields: []
};

const speakingGoals = [
 ['Fluency', 'to find words more quickly and speak with fewer long pauses'],
 ['Accuracy', 'to use vocabulary and grammar more correctly'],
 ['Being clear', 'for other people to understand my pronunciation'],
 ['Interaction', 'to respond to questions and keep a conversation going']
];
const speakingActivities = [
 ['Monologue', 'speaking for 1–2 minutes without interruption'],
 ['Conversation', 'having a natural conversation with you. Ask one question at a time, listen to my answers and respond to what I say']
];
const speakingFeedback = [
 ['After speaking', 'let me finish before giving feedback. Tell me one thing I did well and one thing I could improve'],
 ['Correct me directly', 'when I make an important mistake, briefly say the correct expression and let me move on'],
 ['Help me correct myself', 'when I make an important mistake, give me a small hint or question. Let me try to correct it before showing me the answer']
];
const speakingFeedbackAreas = [
 'Vocabulary and expressions', 'Grammar', 'Pronunciation and clarity',
 'Speaking smoothly and naturally', 'Responding and developing my answers'
];
const speakingNextSteps = [
 ['Practice again', 'give me a chance to repeat or improve my answer using your feedback'],
 ['Remember useful language', 'give me up to three useful expressions or corrections to practice in another conversation']
];
const speakingLevels = ['Help me choose', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

function speakingPreferences(saved, level) {
 return {
  language: 'English',
  level: speakingLevels.includes(saved.level) ? saved.level : level ?? 'Help me choose',
  goal: saved.goal ?? 'Fluency',
  practice: saved.practice ?? 'Conversation',
  topicSource: saved.topicSource ?? 'Give me a topic or question',
  topic: '',
  feedback: saved.feedback ?? 'After speaking',
  feedbackAreas: saved.feedbackAreas ?? [],
  nextSteps: saved.nextSteps ?? ['Practice again']
 };
}

function renderSpeakingChecklist(form, values, update) {
 const setup = document.createElement('div');
 setup.className = 'practice-setup';
 form.append(setup);
 const textField = (parent, key, caption) => {
  const label = document.createElement('label');
  label.textContent = caption;
  const input = document.createElement('input');
  input.type = 'text';
  input.value = values[key];
  input.placeholder = ' ';
  input.oninput = () => {
   values[key] = input.value;
   update();
  };
  label.append(input);
  parent.append(label);
  return label;
 };
 const select = (parent, key, title, options) => appendSelect(parent, title, options, values[key], selection => {
  values[key] = selection;
  update();
 });
 const checklist = (key, title, options) => {
  const group = document.createElement('fieldset');
  group.className = 'feedback speaking-checklist';
  const legend = document.createElement('legend');
  legend.textContent = title;
  group.append(legend);
  const controls = document.createElement('div');
  controls.className = 'speaking-options';
  for (const option of options) {
   const label = document.createElement('label');
   const checkbox = document.createElement('input');
   checkbox.type = 'checkbox';
   checkbox.checked = values[key].includes(option);
   checkbox.onchange = () => {
    values[key] = checkbox.checked ? [...values[key], option] : values[key].filter(item => item !== option);
    update();
   };
   label.append(checkbox, option);
   controls.append(label);
  }
  group.append(controls);
  form.append(group);
 };
 const names = options => options.map(([label]) => label);
 textField(setup, 'language', 'Language I’m learning');
 select(setup, 'level', 'My CEFR level', speakingLevels);
 select(form, 'goal', 'What I want to practice', names(speakingGoals));
 select(form, 'practice', 'How I want to practice', names(speakingActivities));
 const topicSource = select(form, 'topicSource', 'Topic', ['Give me a topic or question', 'Use my topic']);
 const topic = textField(form, 'topic', 'My topic');
 topic.hidden = values.topicSource !== 'Use my topic';
 topicSource.querySelector('select').addEventListener('change', () => {
  topic.hidden = values.topicSource !== 'Use my topic';
 });
 select(form, 'feedback', 'How I want feedback', names(speakingFeedback));
 checklist('feedbackAreas', 'I especially want feedback on (optional)', speakingFeedbackAreas);
 checklist('nextSteps', 'What happens next? (choose one or both)', names(speakingNextSteps));
}

function speakingPartnerPrompt(values) {
 const goal = new Map(speakingGoals).get(values.goal);
 const practice = new Map(speakingActivities).get(values.practice);
 const feedback = new Map(speakingFeedback).get(values.feedback);
 const topic = values.topicSource === 'Use my topic' ? values.topic.trim() : '';
 const isMonologue = values.practice === 'Monologue';
 const practiceLine = isMonologue
  ? 'I want to practice by ' + practice + (topic ? ' about ' + topic + '.' : '. Give me a topic or question.')
  : 'I want to practice by having a natural conversation with you' + (topic ? ' about ' + topic + '.' : '. Give me a topic or question.') +
    ' Ask one question at a time, listen to my answers and respond to what I say.';
 const feedbackFocus = speakingFeedbackAreas.filter(area => values.feedbackAreas.includes(area));
 const nextSteps = speakingNextSteps.filter(([label]) => values.nextSteps.includes(label)).map(([, instruction]) => instruction);
 const levelLine = values.level === 'Help me choose'
  ? 'I am learning ' + values.language.trim() + '. Help me choose an appropriate CEFR level.'
  : 'I am learning ' + values.language.trim() + ' at approximately CEFR level ' + values.level + '.';
 return [
  levelLine,
  'My main speaking goal is ' + goal + '.',
  practiceLine,
  'For feedback, please ' + feedback + '.' +
   (isMonologue && values.feedback !== 'After speaking' ? ' Wait until I finish my monologue before giving this feedback.' : '') +
   (feedbackFocus.length ? ' Focus especially on ' + feedbackFocus.map(area => area.toLowerCase()).join(', ') + '.' : ''),
  'At the end, please ' + nextSteps.join(' and ') + '.',
  'Use language appropriate to my level. Give me enough time to speak, and do not write my answers for me.',
  "Let's begin!"
 ].join('\n\n');
}

function speakingMissing(values) {
 if (!values.language.trim()) return 'Enter the language you’re learning.';
 if (values.topicSource === 'Use my topic' && !values.topic.trim()) return 'Enter your topic or ask the AI to choose one.';
 if (!values.nextSteps.length) return 'Choose one or both next steps.';
 return '';
}
