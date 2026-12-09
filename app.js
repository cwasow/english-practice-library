const $=id=>document.getElementById(id);
library[speakingPartner.id] = speakingPartner;
const entries = [
 [speakingPartner.id, speakingPartner],
 ...Object.entries(library).filter(([key]) => key !== speakingPartner.id)
  .filter(([key]) => key !== 'WRI-12')
  .flatMap(([key, item]) => key === 'WRI-11' ? Object.entries(writingFeedbackActivities) : [[key, item]])
];
Object.assign(library, writingFeedbackActivities);
const unique=list=>[...new Set(list)];
function load(key){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
const defaults=load('english-defaults'), favourites=load('english-favourites');
for (const [oldKey, option] of Object.entries(previousWritingOptions)) {
 if (!favourites[oldKey]) continue;
 favourites['WRI-11'] ??= {...favourites[oldKey], approach: suggestionsFirst, [option]: 'On'};
 delete favourites[oldKey];
}
const feedbackOptions = [
 {key:'tone', label:'Tone', options:['Encouraging', 'Direct'], instructions:['Use an encouraging tone and acknowledge what worked.', 'Use a direct, respectful tone and get to the point.']},
 {key:'length', label:'Length', options:['Brief', 'Detailed'], instructions:['Keep feedback brief and focus on the highest-priority point.', 'Explain why the feedback matters and illustrate it with a short example if helpful.']},
 {key:'method', label:'Method', options:['Give me a hint first', 'Show me the correction'], instructions:['Prompt me to notice and fix the issue myself before showing a correction.', 'After I attempt the task, show a clear correction and give me a chance to apply it.']},
 {key:'timing', label:'Timing for speaking', options:['After the activity', 'After each speaking turn'], instructions:['Save corrective feedback until I finish the whole speaking activity.', 'Offer corrective feedback at natural pauses after completed speaking turns. Never interrupt me mid-turn.'], preferences:false}
];
const compatibleFields = [
 {key:'grammarFocus',label:'Grammar focus (optional)', type:'text', initial:''},
 {key:'vocabularyFocus',label:'Vocabulary I’d like to include (optional)', type:'textarea', initial:''}
];
const readingPractices = new Map([
 ['REA-01', 'Set a purpose for skimming before showing the passage. Ask me to identify the overall message. Ask which part of the text supports my answer.'],
 ['REA-02', 'Give me a specific fact to find, such as a date, place or condition. Ask where I found it and how the nearby wording confirms it.'],
 ['REA-03', 'Ask about a supporting detail or a relationship between details. Ask me to explain the answer using evidence from the passage.'],
 ['REA-04', 'Ask what the text suggests without stating directly. Ask which clues support my inference and accept other plausible interpretations.']
]);
const readingSkills = new Map([
 ['REA-09', 'Choose an unfamiliar word whose meaning I can infer from the text. Ask me to suggest a meaning and name my clues before you explain it.'],
 ['REA-05', 'Ask how a paragraph or section contributes to the structure of the whole text. Ask for a reason.'],
 ['REA-06', 'Pick a reference word, connector or link between ideas. Ask what it refers to or how it connects the ideas.'],
 ['REA-07', 'Ask me to infer the writer’s purpose or opinion and support it with wording from the text. Distinguish the writer from any quoted speaker.'],
 ['REA-08', 'Ask me to identify a claim and its supporting evidence, then evaluate how well the evidence supports it.']
]);
const noReadingFocus = 'No extra focus';
let id,activity,values;

function hasReadingChoices() {
 return readingPractices.has(id) || readingSkills.has(id);
}

function renderReadingChoices(parent) {
 for (const key of readingPractices.keys()) {
  const label = document.createElement('label');
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = values.readingPractices.includes(key);
  checkbox.onchange = () => {
   values.readingPractices = checkbox.checked
    ? [...values.readingPractices, key]
    : values.readingPractices.filter(practice => practice !== key);
   update();
  };
  label.append(checkbox, library[key].title);
  parent.append(label);
 }
}

function readingPrompt() {
 const selected = [...readingPractices].filter(([key]) => values.readingPractices.includes(key));
 const steps = selected.map(([key, instruction]) => library[key].title + ' — ' + instruction);
 const focus = readingSkills.get(values.readingSkill);
 if (focus) steps.push('Extra focus: ' + library[values.readingSkill].title + ' — ' + focus);
 return [
  'Help me understand a reading passage in English. Use one passage for all selected practices. If you create the passage, make it suitable for my level and all selected practices. If I provide the passage and it cannot support a selected practice, tell me why and ask before replacing it.',
  'Set the first reading purpose before showing a generated passage. Work through the following practices in order. Give me one question or task at a time and wait for my answer. Leave the passage available to refer to. Give feedback based on the text and let me try again when useful.',
  steps.join('\n')
 ].join('\n\n');
}


function feedbackFields() {
 const canSpeak = activity.area === 'Speaking' || values.output === 'Speak aloud';
 return feedbackOptions.filter(f => f.key !== 'timing' || canSpeak);
}

function feedbackValue(field, saved) {
 const legacy = field.key === 'length' && (saved.detail ?? defaults.detail) === 'On' ? 'Detailed'
  : field.key === 'timing' && saved.repair === 'On' ? 'After each speaking turn' : '';
 const preferred = saved['feedback-' + field.key] ?? defaults['feedback-' + field.key] ?? legacy;
 return field.options.includes(preferred) ? preferred : field.options[0];
}

function radioChoice(parent, text, selected, action) {
 const label = document.createElement('label');
 const radio = document.createElement('input');
 radio.type = 'radio';
 radio.name = parent.id;
 radio.checked = selected;
 radio.onchange = () => {
  action();
  parent.querySelector('input:checked')?.focus();
 };
 label.append(radio, text);
 parent.append(label);
}

function button(parent,text,action,selected=false,cls=''){
 const b=document.createElement('button');b.textContent=text;b.onclick=action;b.className=cls;b.setAttribute('aria-pressed',selected);parent.append(b);return b;
}
function openActivity(key,saved={}){
 if (Object.hasOwn(previousWritingOptions, key)) {
  saved = {...saved, approach: suggestionsFirst, [previousWritingOptions[key]]: 'On'};
  key = 'WRI-11';
 }
 const previous = activity?.writingChallenge && library[key]?.writingChallenge ? values : {};
 id=Object.hasOwn(library,key)?key:'REA-11';activity=library[id];values={};
 for(const f of activity.fields)values[f.key]=saved[f.key]??previous[f.key]??defaults[f.key]??f.initial;
 if (activity.fields.some(field => field.type === 'multi-select')) {
  const selections = Array.isArray(values.focusArea) ? values.focusArea : [values.focusArea];
  values.focusArea = [...new Set(selections.filter(option => writingFocusOptions.includes(option)))];
 }
 for (const f of feedbackOptions) values['feedback-' + f.key] = feedbackValue(f, saved);
 for (const f of compatibleFields) values[f.key] = '';
 if (hasReadingChoices()) {
  const savedPractices = Array.isArray(saved.readingPractices)
   ? [...readingPractices.keys()].filter(key => saved.readingPractices.includes(key))
   : [];
  values.readingPractices = savedPractices.length ? savedPractices : [readingPractices.has(id) ? id : 'REA-01'];
  values.readingSkill = (saved.readingSkill === '' || readingSkills.has(saved.readingSkill)) ? saved.readingSkill : readingSkills.has(id) ? id : '';
 }
 if (id === speakingPartner.id) values = speakingPreferences(saved, defaults.level);
 history.replaceState(null,'','#'+id);render();
}
function render(){
 for(const key of ['rail','goals','activities','fields'])$(key).replaceChildren();
 $('area').textContent=activity.area;document.title=activity.title+' · English Practice Library';
 for(const area of ['Reading','Listening','Speaking','Writing','Vocabulary','Grammar']){
  const rows=entries.filter(([,a])=>a.area===area);
  button($('rail'),area,()=>openActivity(rows[0][0]),area===activity.area);
 }
 const rows = entries.filter(([,a]) => a.area === activity.area);
 for (const goal of unique(rows.map(([,a]) => a.goal))) {
  const group = rows.filter(([,a]) => a.goal === goal);
  radioChoice($('goals'), goal, goal === activity.goal, () => openActivity(group[0][0]));
  if (goal === activity.goal) {
   if (hasReadingChoices()) {
    renderReadingChoices($('activities'));
    continue;
   }
   for (const [key, practice] of group) {
    radioChoice($('activities'), practice.title, key === id, () => openActivity(key));
   }
  }
 }
 $('star').textContent = favourites[id] ? '★ Saved' : '☆ Save favourite';
 if (id === speakingPartner.id) {
  renderSpeakingChecklist($('fields'), values, update);
  update();
  return;
 }
 const fields = activity.fields.filter(f => f.key !== 'detail' && f.key !== 'repair');
 const form = $('fields');
 if (activity.writingChallenge) {
  const requiredNote = document.createElement('p');
  requiredNote.className = 'required-note';
  requiredNote.textContent = '* Required';
  form.append(requiredNote);
 }
 const setup = document.createElement('div');
 setup.className = 'practice-setup';
 form.append(setup);
 const language = document.createElement('details');
 language.className = 'language-options';
 language.open = Boolean(values.grammarFocus || values.vocabularyFocus);
 const languageSummary = document.createElement('summary');
 languageSummary.textContent = 'Grammar and vocabulary (optional)';
 language.append(languageSummary);
 const suggestions = document.createElement('fieldset');
 suggestions.className = 'feedback writing-suggestions';
 const suggestionsLegend = document.createElement('legend');
 suggestionsLegend.textContent = 'What would I like to see?';
 markRequired(suggestionsLegend);
 suggestions.append(suggestionsLegend);
 for (const f of activity.writingChallenge ? fields : [...fields, ...compatibleFields]) {
  if (f.type === 'multi-select') {
   form.append(renderFocusSelect(f));
   continue;
  }
  const label=document.createElement('label');label.textContent=f.label;
  if (activity.writingChallenge && f.required) markRequired(label);
  const control=document.createElement(f.type==='text'||f.type==='checkbox'?'input':f.type);
  if(f.type==='select')for(const o of f.options)control.add(new Option(o || (f.required ? 'Choose an option' : 'No preference'),o));
  if(control.tagName==='INPUT')control.type=f.type;
  if (activity.writingChallenge && f.required) control.required = true;
  control.value=values[f.key];control.checked=values[f.key]==='On';label.append(control);label.dataset.key=f.key;
  control.oninput=()=>{values[f.key]=f.type==='checkbox'?(control.checked?'On':'Off'):control.value;update()};
  if (f.type === 'textarea' || f.type === 'text') control.placeholder = ' ';
  const isLanguage = compatibleFields.includes(f);
  if (f.group === 'suggestions') {
   if (!suggestions.isConnected) form.append(suggestions);
   label.prepend(control);
   suggestions.append(label);
  }
  else if (f.key === 'level' || f.key === 'source') setup.append(label);
  else if (isLanguage) language.append(label);
  else form.append(label);
 }
 if (activity.writingChallenge) {
  update();
  return;
 }
 if (hasReadingChoices()) {
  const options = [noReadingFocus, ...[...readingSkills.keys()].map(key => library[key].title)];
  appendSelect(form, 'I also want to focus on… (optional)', options,
   values.readingSkill ? library[values.readingSkill].title : noReadingFocus, selection => {
    values.readingSkill = [...readingSkills.keys()].find(key => library[key].title === selection) || '';
    update();
   });
 }
 form.append(language);
 const feedback = document.createElement('fieldset');
 feedback.className = 'feedback';
 const legend = document.createElement('legend');
 legend.textContent = 'Feedback';
 feedback.append(legend);
 const feedbackGrid = document.createElement('div');
 feedbackGrid.className = 'feedback-controls';
 feedback.append(feedbackGrid);
 for (const field of feedbackOptions) {
  const key = 'feedback-' + field.key;
  appendSelect(feedbackGrid, field.label, field.options, values[key], value => {
   values[key] = value;
   update();
  }).id = key;
 }
 $('fields').append(feedback);
 update();
}
function update(){
 if (id === speakingPartner.id) {
  const missing = speakingMissing(values);
  $('preview').textContent = missing ? '' : speakingPartnerPrompt(values);
  $('copy').disabled = Boolean(missing);
  $('star').disabled = Boolean(missing);
  $('status').textContent = missing || 'Ready to copy';
  $('next').textContent = speakingPartner.launch;
  return;
 }
 const reading = hasReadingChoices();
 const parts = [reading ? readingPrompt() : activity.base];
 if (id === 'WRI-11') {
  const approach = draftFeedbackApproach(values);
  if (approach) parts.push(approach);
  const followUp = writingFollowUps[values.followUp];
  if (followUp) parts.push(followUp);
 }
 const missing = [];
 const needsPractice = reading && values.readingPractices.length === 0;
 for(const f of activity.fields.filter(f => f.key !== 'detail' && f.key !== 'repair')){
  const [key, expected] = f.when.split(/ (?:=|!=) /);
  const matches = Array.isArray(values[key]) ? values[key].includes(expected) : values[key] === expected;
  const visible = f.when === 'Always' || (f.when.includes(' != ') ? !matches : matches);
  const label=$('fields').querySelector('[data-key="'+f.key+'"]');label.hidden=!visible;label.style.display=visible?'':'none';
  if(!visible){if(!activity.writingChallenge){values[f.key]=f.initial;label.lastChild.value=f.initial}continue}
  const selected = values[f.key];
  const value = Array.isArray(selected) ? selected.filter(option => option !== 'Other').join(', ') : String(selected).trim();
  if (!(Array.isArray(selected) ? selected.length : value) && f.required) missing.push(f.label);
  if (f.bind && value && f.group !== 'suggestions' &&
      !(['focusArea', 'question', 'format'].includes(f.key) && value === 'Other') &&
      !(f.key === 'focusDetail' && !values.focusArea?.length)) parts.push(f.bind.replace('{value}',()=>value));
 }
 if (activity.writingChallenge) {
  const suggestions = $('fields').querySelector('.writing-suggestions');
  const showSuggestions = values.approach === suggestionsFirst;
  if (suggestions) suggestions.hidden = !showSuggestions;
  if (showSuggestions && !writingSuggestionFields.some(f => values[f.key] === 'On')) {
   missing.push('Choose at least one suggestion');
  }
  $('preview').textContent = parts.join('\n\n');
  $('copy').disabled = missing.length > 0;
  $('star').disabled = false;
  $('status').textContent = missing.length ? 'Complete this field to copy your prompt: ' + missing[0] : 'Ready to copy';
  $('next').textContent = writingFeedbackInstructions(id, values.source, values.followUp);
  return;
 }
 const grammar = values.grammarFocus.trim();
 const vocabulary = values.vocabularyFocus.trim();
 if (grammar) parts.push('Grammar I’d like to practise: ' + grammar);
 if (vocabulary) parts.push('Vocabulary I’d like to include: ' + vocabulary);
 if (grammar || vocabulary) {
  parts.push('Include my requested language incidentally and naturally when it fits the activity. Keep the main learning goal and use examples that sound natural.');
 }
 const activeFeedback = feedbackFields();
 for (const field of feedbackOptions) {
  document.getElementById('feedback-' + field.key).hidden = !activeFeedback.includes(field);
 }
 parts.push('Use these preferences whenever you give feedback on my performance, including when the activity suggests a different feedback style. Keep the practice format and any steps needed to help me complete the task.\n' +
  activeFeedback.map(field => field.instructions[field.options.indexOf(values['feedback-' + field.key])]).join(' '));
 $('preview').textContent = needsPractice ? '' : parts.join('\n\n');
 $('copy').disabled = needsPractice || missing.length > 0;
 $('star').disabled = needsPractice;
 $('status').textContent = needsPractice ? 'Choose at least one reading practice.'
  : missing.length ? 'Complete this field to copy your prompt: ' + missing[0] : 'Ready to copy';
 $('next').textContent=values.mode==='Record myself'?'Copy the prompt into your AI chat. Open your recorder, speak aloud and listen back before responding.':activity.launch;
}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('preview').textContent);$('status').textContent='Copied to clipboard'}catch{const r=document.createRange();r.selectNodeContents($('preview'));getSelection().removeAllRanges();getSelection().addRange(r);$('status').textContent='Prompt selected. Use your device’s Copy command.'}};
$('star').onclick = () => {
 if (favourites[id]) {
  delete favourites[id];
 } else if (id === speakingPartner.id) {
  const {language, topic, ...saved} = values;
  favourites[id] = saved;
 } else {
  const saved = Object.fromEntries(activity.fields
   .filter(f => ['checkbox', 'select', 'multi-select'].includes(f.type))
   .map(f => [f.key, values[f.key]]));
  for (const field of feedbackFields()) {
   const key = 'feedback-' + field.key;
   saved[key] = values[key];
  }
  if (hasReadingChoices()) {
   saved.readingPractices = [...values.readingPractices];
   saved.readingSkill = values.readingSkill;
  }
  favourites[id] = saved;
 }
 save('english-favourites', favourites);
 render();
};
function modal(title){$('dialogTitle').textContent=title;$('dialogBody').replaceChildren();document.querySelector('dialog').showModal()}
$('favs').onclick=()=>{modal('Favourites');const ids=Object.keys(favourites).filter(k=>library[k]);if(!ids.length)$('dialogBody').textContent='Save an activity using ☆ Save favourite.';for(const k of ids)button($('dialogBody'),library[k].area+' · '+library[k].title,()=>{openActivity(k,favourites[k]);document.querySelector('dialog').close()})};
function markRequired(label) {
 const marker = document.createElement('span');
 marker.className = 'required-mark';
 marker.setAttribute('aria-hidden', 'true');
 marker.textContent = ' *';
 label.append(marker);
}

function renderFocusSelect(field) {
 const group = document.createElement('div');
 group.dataset.key = field.key;
 const label = document.createElement('label');
 label.textContent = field.label;
 markRequired(label);
 const select = document.createElement('select');
 const chips = document.createElement('ul');
 chips.className = 'focus-chips';
 chips.setAttribute('aria-label', 'Selected focus areas');
 label.append(select);
 group.append(label, chips);

 function refresh() {
  const selected = values[field.key];
  select.replaceChildren(new Option('Add a focus area', ''));
  for (const option of field.options) {
   if (!selected.includes(option)) select.add(new Option(option, option));
  }
  select.setAttribute('aria-required', String(selected.length === 0));
  chips.replaceChildren();
  for (const option of selected) {
   const item = document.createElement('li');
   const remove = document.createElement('button');
   remove.type = 'button';
   remove.setAttribute('aria-label', 'Remove ' + option);
   remove.textContent = option + ' ×';
   remove.onclick = () => {
    values[field.key] = selected.filter(value => value !== option);
    refresh();
    select.focus();
    update();
   };
   item.append(remove);
   chips.append(item);
  }
 }
 select.onchange = () => {
  if (!select.value) return;
  values[field.key] = [...values[field.key], select.value];
  refresh();
  update();
 };
 refresh();
 return group;
}

function appendSelect(parent, text, options, value, onChange) {
 const label = document.createElement('label');
 const select = document.createElement('select');
 label.textContent = text;
 for (const option of options) select.add(new Option(option, option));
 select.value = value;
 select.onchange = () => onChange(select.value);
 label.append(select);
 parent.append(label);
 return label;
}

$('prefs').onclick = () => {
 modal('My defaults');
 const choices = [
  ['level', 'English level', ['Help me choose','A1','A2','B1','B2','C1','C2'], defaults.level || 'Help me choose'],
  ...feedbackOptions.filter(f => f.preferences !== false).map(f => [
   'feedback-' + f.key, 'Feedback ' + f.label.toLowerCase(), f.options, feedbackValue(f, {})
  ])
 ];
 for (const [key, label, options, value] of choices) {
  appendSelect($('dialogBody'), label, options, value, selection => {
   defaults[key] = values[key] = selection;
   save('english-defaults', defaults);
   render();
  });
 }
};
$('close').onclick=()=>document.querySelector('dialog').close();$('browse').onclick=()=>document.querySelector('nav').classList.toggle('open');
$('fields').onsubmit = event => event.preventDefault();
window.onhashchange=()=>openActivity(location.hash.slice(1));openActivity(location.hash.slice(1));
