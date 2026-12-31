// What each kind of professional can do here today, with a live example and the gaps stated
import {$,$$,main,esc,num,plural} from './core.js';
import {dossier,pc} from './dossier.js';
import {enquiry,enquiryNote} from './core.js';
import {far} from './core.js';
const L=(u,t)=>`<a href="${u}">${t}</a>`,R=(s,t)=>L('#/report?scope='+encodeURIComponent(s),t),A=(s,t)=>L('#/analytics?place='+encodeURIComponent(s),t);
const ROLE=[['developers','Developers','near:43.7065,-79.3985,1,Eglinton station',
 ['What else is planned around a site, and how far along each file is','How much of the nearby pipeline is approved and how much is undecided','Which heights and densities have been approved close by'],
 [[A('near:43.7065,-79.3985,1,Eglinton station','Analyse a circle around any station'),'or save any point and radius in the workspace'],[L('#/data','Filter by stage, use, storeys, homes and date'),'then export or compare'],[L('#/compare-projects','Compare up to four projects'),'with the basis of each figure'],[L('#/workspace','Follow a site'),'and see recorded file changes']],
 o=>`${plural(o.open.length,'open project')} within 1 km of Eglinton station, ${num(o.und.length)} without an approval. They hold ${num(o.homesOpen)} homes.`,
 'No land prices, ownership, servicing capacity or sales. Developer names exist only for tracked towers.'],
['cre','Commercial real estate','city:Toronto',
 ['Where non-residential space is proposed, and at what stage','Which areas are adding the most homes around existing commercial streets','What supply could arrive near a building you represent'],
 [[L('#/data?use=M&sort=space&dir=desc','Mixed-use files, by non-residential floor area'),''],[A('city:Toronto','Municipal pipeline and largest files'),''],[L('#/compare-areas','Compare two to four areas'),'with downloads'],[R('city:Toronto','Municipal PDF report'),'']],
 o=>`Open Toronto files include ${num(o.space)} m² of non-residential space, across ${num(o.open.filter(p=>p.space.v).length)} projects.`,
 'No leases, rents, vacancies or transactions. Files do not separate retail from office, so the total is not a retail or office supply figure.'],
['planning','Planning consultants','nb:Mount Pleasant East',
 ['What has been applied for in a neighbourhood and in which file','How a municipality’s wording maps to a common stage','Which nearby files belong in a planning rationale'],
 [[L('#/neighbourhoods','158 Toronto neighbourhood pages'),'on one template'],[L('#/methodology?at=status','The status mapping'),'with the original wording'],[L('#/data','Export to Excel, CSV or GeoJSON'),'with file numbers and sources'],[R('nb:Mount Pleasant East','Neighbourhood PDF report'),'with numbered sources']],
 o=>`Mount Pleasant East has ${plural(o.open.length,'open project')}. ${num(o.access.now)} are within 800 m of an open station in a straight line.`,
 'No zoning or official plan layers, and no decision documents. Follow the official link on each record for those.'],
['retail','Retail and site selection','nb:Etobicoke City Centre',
 ['Where homes are being added, compared with who lives there now','How household size, tenure, income and commuting differ between areas','Which schools, libraries and stations are close'],
 [[L('#/compare-areas?p=nb%3AEtobicoke%20City%20Centre&p=nb%3ADowntown%20Yonge%20East','Compare neighbourhood profiles'),''],[A('nb:Etobicoke City Centre','Census, pipeline and amenities together'),''],[L('#/map','Map with stations, parks and planning files'),'']],
 o=>`Etobicoke City Centre had ${num(o.census.homes)} households in 2021. Open files there hold ${num(o.homesOpen)} homes, some of which may never be built.`,
 'No foot traffic, spending, competitor or sales data. Census figures describe May 2021, and only Toronto has neighbourhood-level figures here.'],
['infrastructure','Infrastructure consultants','line:ontario',
 ['How much development sits along a line, and at what stage','Which areas would be close to a station once planned lines open','Where files cluster by square kilometre'],
 [[A('line:ontario','Development along the Ontario Line'),'or any other line'],[L('#/transit','Transit and infrastructure pages'),'with agency sources'],[R('line:ontario','Corridor PDF report'),''],[L('#/skyline?files=1','3D model with planning files'),'']],
 o=>`${plural(o.open.length,'open project')} ${o.open.length===1?'is':'are'} within 800 m of the Ontario Line route, holding ${num(o.homesOpen)} homes.`,
 'No ridership, capacity or travel times. Being near a line does not show that the line caused a project.']];
const LATER=[['Accounts and shared team lists','A login service and a private database'],['Email alerts when a followed file changes','The above, plus a mail service'],['Data access through an API','A server that can check keys and limit use'],['Custom research and wider coverage','Staff time and data agreements with more municipalities']];
export function industry(_,qs,ctx){let k=new URLSearchParams(qs).get('role');if(!ROLE.some(r=>r[0]===k))k=ROLE[0][0];
 main.innerHTML=`<div class="in an"><header class="wbh" style="padding-top:26px"><div><h1>For industry</h1><p>What the records can support in your work, the tools for it, and what is missing. Everything listed here works now and is free.</p></div></header>
<nav class="seg wrap" aria-label="Your field">${ROLE.map(([i,n])=>`<button data-r="${i}">${n}</button>`).join('')}</nav><div id="iw" aria-live="polite"></div>
<section class="sect"><h2>Tracked-tower tables</h2><p class="soft" style="margin:8px 0 14px">Developer and architect lists, homes by completion year, and station checks, from the ${L('#/data?set=towers','towers we follow')}.</p><a class="btn" href="#/industry?for=dev">Open the tables</a></section>
<section class="sect"><h2>Not offered yet</h2><p class="soft" style="margin:8px 0 14px;max-width:72ch">This is a static public site. There are no accounts, subscriptions or paid features today. The items below would need a backend first, and none of them can be bought.</p><div class="tw"><table><thead><tr><th scope="col">Possible later</th><th scope="col">What it needs first</th></tr></thead><tbody>${LATER.map(r=>`<tr><th scope="row">${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</tbody></table></div><p style="margin-top:18px"><a class="btn" href="${enquiry('Industry interest','My role:\n\nThe area I follow:\n\nWhat I would use each week:\n')}">Tell us what you would use</a></p><p class="soft fine" style="margin-top:10px">${enquiryNote}</p></section></div>`;
 const draw=()=>{const [i,n,v,D,T,ex,lim]=ROLE.find(r=>r[0]===k);$$('[data-r]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.r===k));$('#iw').innerHTML=`<div class="iwg"><div><h2>${n}</h2><h3 class="gh">Questions the records can help with</h3><ul class="dots">${D.map(x=>`<li>${x}</li>`).join('')}</ul><h3 class="gh">What is missing</h3><p>${lim}</p></div><div class="fig" style="margin:0"><h3>Tools</h3><ul class="lst">${T.map(([a,b])=>`<li><span>${a} <small>${b}</small></span></li>`).join('')}</ul><h3 class="gh">Example from today’s records</h3><p class="big" id="iex">Counting…</p><p class="srcline">Worked out live. ${A(v,'See the working')}</p></div></div>`;ctx.sync('#/industry?role='+k);const me=k;dossier(v).then(o=>{if(me===k&&$('#iex'))$('#iex').textContent=ex(o)}).catch(()=>{if($('#iex'))$('#iex').textContent='The records did not load. Reload to try again.'})};
 main.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(b){k=b.dataset.r;draw()}},{signal:ctx.signal});draw();return {t:'For industry',d:'How developers, brokers, planners, retailers and infrastructure consultants can use GTA development records, and what is missing.'}}
