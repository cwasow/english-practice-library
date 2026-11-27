const $=id=>document.getElementById(id);
const entries=Object.entries(library);
const unique=list=>[...new Set(list)];
function load(key){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
const defaults=load('english-defaults'), favourites=load('english-favourites');
let id,activity,values;
function button(parent,text,action,selected=false,cls=''){
 const b=document.createElement('button');b.textContent=text;b.onclick=action;b.className=cls;b.setAttribute('aria-pressed',selected);parent.append(b);return b;
}
function openActivity(key,saved={}){
 id=Object.hasOwn(library,key)?key:'REA-11';activity=library[id];values={};
 for(const f of activity.fields)values[f.key]=saved[f.key]??defaults[f.key]??f.initial;
 history.replaceState(null,'','#'+id);render();
}
function render(){
 for(const key of ['rail','goals','activities','fields'])$(key).replaceChildren();
 $('area').textContent=activity.area;document.title=activity.title+' · English Practice Library';
 for(const area of ['Reading','Listening','Speaking','Writing','Vocabulary','Grammar']){
  const rows=entries.filter(([,a])=>a.area===area);
  button($('rail'),area,()=>openActivity(rows[0][0]),area===activity.area);
  if(area!==activity.area)continue;
  for(const goal of unique(rows.map(([,a])=>a.goal))){
   const group=rows.filter(([,a])=>a.goal===goal);
   for(const parent of ['rail','goals'])button($(parent),goal,()=>openActivity(group[0][0]),goal===activity.goal,parent==='rail'?'sub':'');
   if(goal===activity.goal)for(const [k,a] of group)button($('activities'),a.title,()=>openActivity(k),k===id);
  }
 }
 for(const f of [...activity.fields].sort((a,b)=>Number(['level','detail'].includes(a.key))-Number(['level','detail'].includes(b.key)))){
  const label=document.createElement('label');label.textContent=f.label;
  const control=document.createElement(f.type==='text'||f.type==='checkbox'?'input':f.type);
  if(f.type==='select')for(const o of f.options)control.add(new Option(o,o));
  if(control.tagName==='INPUT')control.type=f.type;
  control.value=values[f.key];control.checked=values[f.key]==='On';label.append(control);label.dataset.key=f.key;
  control.oninput=()=>{values[f.key]=f.type==='checkbox'?(control.checked?'On':'Off'):control.value;update()};
  $('fields').append(label);
 }
 $('star').textContent=favourites[id]?'★ Saved':'☆ Save favourite';update();
}
function update(){
 const parts=[activity.base],missing=[];
 for(const f of activity.fields){
  const [key,expected]=f.when.split(' = ');const visible=f.when==='Always'||values[key]===expected;
  const label=$('fields').querySelector('[data-key="'+f.key+'"]');label.hidden=!visible;label.style.display=visible?'':'none';
  if(!visible){values[f.key]=f.initial;label.lastChild.value=f.initial;continue}
  const value=String(values[f.key]).trim();if(!value&&f.required)missing.push(f.label);
  if(value)parts.push(f.bind.replace('{value}',()=>value));
 }
 $('preview').textContent=parts.join('\n\n');$('copy').disabled=!!missing.length;
 $('status').textContent=missing.length?'Complete this field to copy your prompt: '+missing[0]:'Ready to copy';
 $('next').textContent=values.mode==='Record myself'?'Copy the prompt into your AI chat. Open your recorder, speak aloud and listen back before responding.':activity.launch;
}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('preview').textContent);$('status').textContent='Copied to clipboard'}catch{const r=document.createRange();r.selectNodeContents($('preview'));getSelection().removeAllRanges();getSelection().addRange(r);$('status').textContent='Prompt selected. Use your device’s Copy command.'}};
$('star').onclick=()=>{if(favourites[id])delete favourites[id];else favourites[id]=Object.fromEntries(activity.fields.filter(f=>['checkbox','select'].includes(f.type)).map(f=>[f.key,values[f.key]]));save('english-favourites',favourites);render()};
function modal(title){$('dialogTitle').textContent=title;$('dialogBody').replaceChildren();document.querySelector('dialog').showModal()}
$('favs').onclick=()=>{modal('Favourites');const ids=Object.keys(favourites).filter(k=>library[k]);if(!ids.length)$('dialogBody').textContent='Save an activity using ☆ Save favourite.';for(const k of ids)button($('dialogBody'),library[k].area+' · '+library[k].title,()=>{openActivity(k,favourites[k]);document.querySelector('dialog').close()})};
$('prefs').onclick=()=>{modal('My defaults');for(const [key,text,opts] of [['level','English level',['Help me choose','A1','A2','B1','B2','C1','C2']],['detail','More explanation',['Off','On']]]){
 const label=document.createElement('label'),s=document.createElement('select');label.textContent=text;opts.forEach(o=>s.add(new Option(o,o)));s.value=defaults[key]??opts[0];s.onchange=()=>{defaults[key]=values[key]=s.value;save('english-defaults',defaults);render()};label.append(s);$('dialogBody').append(label)}};
$('close').onclick=()=>document.querySelector('dialog').close();$('browse').onclick=()=>document.querySelector('nav').classList.toggle('open');
window.onhashchange=()=>openActivity(location.hash.slice(1));openActivity(location.hash.slice(1));
