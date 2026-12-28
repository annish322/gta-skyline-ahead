// What the skyline shows in a given year, what changed since another year, and which projects pass the filters.
// No drawing here: this file only reads the project list, so `node skyline/test.mjs` can check it.
import {TOWERS,DONE_S,BUILD_S,OK_S,look} from '../data.js';

export const TODAY=2026;
// Snapshots a visitor can choose. 2035 and 2040 stay because shared links use them, although no source dates anything after LAST yet.
export const SNAPS=[1990,2000,2010,2015,2020,2026,2027,2028,2030,2035,2040];
export const LAST=Math.max(...TOWERS.filter(d=>d.s!==DONE_S&&d.y).map(d=>d.y));
export const snap=y=>SNAPS.includes(+y)?+y:null;
export const layer=d=>d.s===DONE_S?'done':d.s===BUILD_S?'build':d.s===OK_S?'ok':'plan';

// '' hidden, 'solid' standing, 'ghost' see-through. Before today only finished towers count, by the year they were finished.
export const lookAt=(d,y,plans=false)=>y>=TODAY?look(d,y,plans):d.s===DONE_S&&d.y<=y?'solid':'';

/* What is different between two years, in either direction */
export function changes(a,b,L=TOWERS){const [x,y]=a<b?[a,b]:[b,a],o={from:x,to:y,back:b<a,finished:[],expected:[],started:[]};
 for(const d of L){const p=lookAt(d,x),q=lookAt(d,y);if(p===q)continue;if(d.s===DONE_S)o.finished.push(d);else if(q==='solid'&&y>TODAY)o.expected.push(d);else if(!p&&q==='ghost'||!p&&q)o.started.push(d)}
 for(const k of ['finished','expected','started'])o[k].sort((m,n)=>(n.h||0)-(m.h||0));o.all=[...o.finished,...o.expected,...o.started];return o}

const s=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
// One plain sentence for the chosen year. A future year is always called an estimate.
export function sentence(y){if(y<TODAY)return `Tracked towers finished by ${y}. Other mapped buildings carry no date in our data, so they stay in view.`;
 if(y===TODAY)return 'Today. See-through amber towers are under construction, drawn at their planned height.';
 if(y>LAST)return `No source we track publishes a completion year after ${LAST}, so ${y} looks the same as ${LAST}.`;
 return `From published estimates, which often slip. Only towers already under construction have one.`}
export function headline(a,b,L=TOWERS){const c=changes(a,b,L);if(a===b||!c.all.length)return '';const p=[];if(c.finished.length)p.push(`${s(c.finished.length,'tracked tower')} finished`);if(c.expected.length)p.push(`${c.expected.length} expected to finish`);if(c.started.length)p.push(`${c.started.length} under construction`);return `${c.from} to ${c.to}: ${p.join(', ')}`}
// Towers finished, or expected, between one snapshot and the next. Drives the bars on the timeline.
export const BARS=SNAPS.map((y,i)=>{const a=i?SNAPS[i-1]:0;return TOWERS.filter(d=>d.y>a&&d.y<=y&&(d.s===DONE_S?d.y<=TODAY:y>TODAY&&(d.y>TODAY||a===TODAY))).length});

/* Filters. An unknown value never passes a limit, because we cannot say it meets it. */
export const BLANK={h:0,f:0,type:'',city:'',done:''};
export const passes=(d,q)=>(!q.h||d.h>=q.h)&&(!q.f||d.f>=q.f)&&(!q.type||d.group===q.type)&&(!q.city||d.c===q.city)&&(!q.done||(q.done==='none'?!d.y:q.done==='past'?d.s===DONE_S:q.done==='2020'?d.s===DONE_S&&d.y>=2020:d.s!==DONE_S&&d.y===+q.done));
export const YEARSOUT=[...new Set(TOWERS.filter(d=>d.s!==DONE_S&&d.y).map(d=>d.y))].sort();

/* Lists worth opening first. Each is a plain rule over the records, not a recommendation. */
const up=TOWERS.filter(d=>d.s!==DONE_S),by=k=>(a,b)=>(b[k]||0)-(a[k]||0);
export const SPOTS=[
 {id:'rising',n:'Tallest now under construction',L:up.filter(d=>d.s===BUILD_S&&d.h).sort(by('h')).slice(0,6)},
 {id:'next',n:'Expected to finish next',L:up.filter(d=>d.s===BUILD_S&&d.y&&d.y>=TODAY).sort((a,b)=>a.y-b.y||(b.h||0)-(a.h||0)).slice(0,6)},
 {id:'approved',n:'Tallest approved, not started',L:up.filter(d=>d.s===OK_S&&d.h).sort(by('h')).slice(0,6)},
 {id:'homes',n:'Most homes planned',L:up.filter(d=>d.homes).sort(by('homes')).slice(0,6)}];

// Facts nobody has published for a project, named once instead of shown as empty rows
export const gaps=d=>[['d','developer'],['a','street address'],['h','height in metres'],['homes','number of homes'],['y','completion year']].filter(([k])=>!d[k]&&!(k==='homes'&&(d.group==='Office'||d.group==='Hotel'||d.s===DONE_S))).map(g=>g[1]);
