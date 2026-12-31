// Commercial offer. Every price here is a proposal and nothing is on sale. This is the only file to edit when prices or plan contents change.
// SHOW_PRICES false hides the amounts. A plan or service can be bought only when it has a checkout address from a payment provider,
// and even then this site cannot unlock anything by itself: see docs/commercial.md.
export const SHOW_PRICES=true,CURRENCY='CAD';
// needs: what has to exist before the item can be delivered. Empty means it works on this site today, free.
export const PLANS=[
 {id:'individual',name:'Individual',price:29,per:'month',has:[['Research access to every record'],['Saved locations'],['Development exploration in 3D and on the map']],checkout:''},
 {id:'professional',name:'Professional',price:99,per:'month',has:[['Advanced filters'],['Site Intelligence'],['PDF reports'],['Saved projects and watchlists']],checkout:''},
 {id:'business',name:'Business',price:249,per:'month',has:[['Several monitored locations'],['Excel, CSV and GeoJSON exports'],['Shared workspaces','accounts and a private database'],['Email alerts','accounts and a mail service']],checkout:''},
 {id:'enterprise',name:'Enterprise',price:null,per:'',has:[['Custom research','staff time'],['Team permissions','accounts and a private database'],['API access','an API server'],['Tailored data services','staff time and data agreements']],checkout:''}];
export const SERVICES=[
 {id:'basic',name:'Neighbourhood report',from:150,to:300,about:'One neighbourhood or district, checked by a person against the source files.',checkout:''},
 {id:'site',name:'Site intelligence report',from:400,to:1000,about:'One address and distance, with the nearby files read and summarised.',checkout:''},
 {id:'custom',name:'Custom research',from:1000,to:null,about:'A question of your own: a corridor, a municipality or several sites.',checkout:''},
 {id:'geo',name:'Geographic visualisation',from:500,to:2500,more:true,about:'Maps and 3D views of an area for a presentation or a proposal.',checkout:''}];
const n=v=>'$'+v.toLocaleString('en-CA');
export const planPrice=p=>!SHOW_PRICES?'':p.price==null?'Custom':`${n(p.price)} a ${p.per}`;
export const servicePrice=s=>!SHOW_PRICES?'':s.to==null?n(s.from)+' and up':`${n(s.from)} to ${n(s.to)}${s.more?' or more':''}`;
export const PROPOSED='Proposed prices in Canadian dollars. They are not confirmed and nothing is on sale yet.';
