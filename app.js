const $=id=>document.getElementById(id);
const entries=Object.entries(library);
const unique=list=>[...new Set(list)];
function load(key){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
const defaults=load('english-defaults'), favourites=load('english-favourites');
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
let id,activity,values;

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
 id=Object.hasOwn(library,key)?key:'REA-11';activity=library[id];values={};
 for(const f of activity.fields)values[f.key]=saved[f.key]??defaults[f.key]??f.initial;
 for (const f of feedbackOptions) values['feedback-' + f.key] = feedbackValue(f, saved);
 for (const f of compatibleFields) values[f.key] = '';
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
   for (const [key, practice] of group) {
    radioChoice($('activities'), practice.title, key === id, () => openActivity(key));
   }
  }
 }
 const fields = activity.fields.filter(f => f.key !== 'detail' && f.key !== 'repair');
 for (const f of [...fields, ...compatibleFields]) {
  const label=document.createElement('label');label.textContent=f.label;
  const control=document.createElement(f.type==='text'||f.type==='checkbox'?'input':f.type);
  if(f.type==='select')for(const o of f.options)control.add(new Option(o,o));
  if(control.tagName==='INPUT')control.type=f.type;
  control.value=values[f.key];control.checked=values[f.key]==='On';label.append(control);label.dataset.key=f.key;
  control.oninput=()=>{values[f.key]=f.type==='checkbox'?(control.checked?'On':'Off'):control.value;update()};
  $('fields').append(label);
 }
 const feedback = document.createElement('fieldset');
 feedback.className = 'feedback';
 const legend = document.createElement('legend');
 legend.textContent = 'Feedback';
 feedback.append(legend);
 for (const field of feedbackOptions) {
  const key = 'feedback-' + field.key;
  appendSelect(feedback, field.label, field.options, values[key], value => {
   values[key] = value;
   update();
  }).id = key;
 }
 $('fields').append(feedback);
 $('star').textContent=favourites[id]?'★ Saved':'☆ Save favourite';update();
}
function update(){
 const parts=[activity.base],missing=[];
 for(const f of activity.fields.filter(f => f.key !== 'detail' && f.key !== 'repair')){
  const [key,expected]=f.when.split(' = ');const visible=f.when==='Always'||values[key]===expected;
  const label=$('fields').querySelector('[data-key="'+f.key+'"]');label.hidden=!visible;label.style.display=visible?'':'none';
  if(!visible){values[f.key]=f.initial;label.lastChild.value=f.initial;continue}
  const value=String(values[f.key]).trim();if(!value&&f.required)missing.push(f.label);
  if(value)parts.push(f.bind.replace('{value}',()=>value));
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
 $('preview').textContent=parts.join('\n\n');$('copy').disabled=!!missing.length;
 $('status').textContent=missing.length?'Complete this field to copy your prompt: '+missing[0]:'Ready to copy';
 $('next').textContent=values.mode==='Record myself'?'Copy the prompt into your AI chat. Open your recorder, speak aloud and listen back before responding.':activity.launch;
}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('preview').textContent);$('status').textContent='Copied to clipboard'}catch{const r=document.createRange();r.selectNodeContents($('preview'));getSelection().removeAllRanges();getSelection().addRange(r);$('status').textContent='Prompt selected. Use your device’s Copy command.'}};
$('star').onclick=()=>{if(favourites[id])delete favourites[id];else favourites[id]=Object.fromEntries(activity.fields.filter(f=>['checkbox','select'].includes(f.type)).map(f=>[f.key,values[f.key]]).concat(feedbackFields().map(f=>['feedback-'+f.key,values['feedback-'+f.key]])));save('english-favourites',favourites);render()};
function modal(title){$('dialogTitle').textContent=title;$('dialogBody').replaceChildren();document.querySelector('dialog').showModal()}
$('favs').onclick=()=>{modal('Favourites');const ids=Object.keys(favourites).filter(k=>library[k]);if(!ids.length)$('dialogBody').textContent='Save an activity using ☆ Save favourite.';for(const k of ids)button($('dialogBody'),library[k].area+' · '+library[k].title,()=>{openActivity(k,favourites[k]);document.querySelector('dialog').close()})};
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
