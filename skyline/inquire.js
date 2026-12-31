// The inquiry form for a tracked project. It sends only to a private place set in config.js, never to a public GitHub issue,
// because it carries a visitor's contact details. With nowhere to send, the button shows only on a local preview.
import {CONFIG} from '../config.js';
import {esc} from '../core.js';

const to=CONFIG.inquiries||CONFIG.email||'',byForm=/^https:\/\//.test(to),local=/^(localhost|127\.0\.0\.1)$/.test(globalThis.location?.hostname||'');
export const canAsk=!!to||local;
const WANTS=['Buying','Renting or leasing','Investing','Something else'];
let box=null;

const form=d=>`<form><button type="button" class="x" aria-label="Close">×</button><h2 id="iqh">Inquire about ${esc(d.n)}</h2><p class="soft">GTA Skyline Ahead is an independent guide. It does not represent the developer or owner, and cannot promise that anything here is for sale or lease.</p>
${to?'':'<p class="iqw"><b>Preview only.</b> No inbox is set in config.js, so nothing will be sent. Visitors to the live site do not see this button yet.</p>'}
<label>Name<input name="name" autocomplete="name" maxlength="100" required></label><div class="iq2"><label>Email<input type="email" name="email" autocomplete="email" maxlength="200" required></label><label>Phone <small>optional</small><input type="tel" name="phone" autocomplete="tel" maxlength="40"></label></div>
<label>I am interested in<select name="interest" required><option value="">Choose one</option>${WANTS.map(w=>`<option>${w}</option>`).join('')}</select></label><label>Message <small>optional</small><textarea name="message" rows="3" maxlength="2000"></textarea></label>
<input class="iqt" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">
<label class="iqc"><input type="checkbox" name="share"><span>You may pass my details to an agent, developer or landlord who can help with this inquiry. They may pay this site for the introduction. <small>Optional. Without it, only GTA Skyline Ahead sees your inquiry.</small></span></label>
<p class="soft iqp">Your details are used only to answer this inquiry${byForm?`, and reach us through ${esc(new URL(to).hostname)}`:''}. This site keeps no copy. Ask us at any time to delete them.</p>
<p class="iqs" role="status"></p><button class="btn go">${to&&!byForm?'Write the email':'Send inquiry'}</button></form>`;

export function inquire(d){
 if(!box){box=document.createElement('dialog');box.id='inq';box.setAttribute('aria-labelledby','iqh');document.body.append(box);
  // Only a press that also starts on the backdrop closes it, so dragging to select text cannot lose what was typed
  let outside=false;box.addEventListener('pointerdown',e=>{outside=e.target===box});box.addEventListener('click',e=>{if(e.target.closest('.x')||outside&&e.target===box)box.close()});
  addEventListener('hashchange',()=>{if(box.open&&!location.hash.includes('tower='+box.dataset.id))box.close()})}
 // The same project keeps a half-written inquiry; another project, or one already sent, starts fresh
 if(box.dataset.id!==d.id){box.dataset.id=d.id;box.innerHTML=form(d);box.querySelector('form').addEventListener('submit',e=>{e.preventDefault();send(d,e.target)})}
 box.showModal();(box.querySelector('[name=name]')||box.querySelector('button')).focus()}

async function send(d,f){
 const say=(t,bad)=>{const s=f.querySelector('.iqs');s.textContent=t;s.classList.toggle('bad',!!bad)},v=Object.fromEntries(new FormData(f)),btn=f.querySelector('.btn');
 if(!v.name.trim())return say('Please enter your name.',1);
 const m={project:d.n,status:d.s,municipality:d.c,page:`${location.origin}${location.pathname}#/tower/${d.id}`,name:v.name.trim(),email:v.email.trim(),phone:v.phone.trim(),interest:v.interest,message:v.message.trim(),may_share_with_agents_or_developers:v.share?'Yes':'No'};
 if(!to)return say('This is a preview, so nothing was sent.');
 if(!byForm){const body=Object.entries(m).filter(([,x])=>x).map(([k,x])=>k.replaceAll('_',' ')+': '+x).join('\n');location.href=`mailto:${to}?subject=${encodeURIComponent('Inquiry: '+d.n)}&body=${encodeURIComponent(body)}`;return say('Your email app should open with the message filled in. It is sent only when you press send there.')}
 btn.disabled=true;say('Sending…');
 try{const r=await fetch(to,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({...m,_subject:'Inquiry: '+d.n,_gotcha:v._gotcha}),signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(r.status);
  if(!f.isConnected)return;f.innerHTML=`<button type="button" class="x" aria-label="Close">×</button><h2 id="iqh" tabindex="-1">Inquiry sent</h2><p>Thank you. Your inquiry about ${esc(d.n)} is on its way, and any reply will go to ${esc(m.email)}.</p>`;f.querySelector('h2').focus();box.dataset.id=''}
 catch{say('We could not confirm that your inquiry was sent. What you wrote is still here, so please try again.',1);btn.disabled=false}}
