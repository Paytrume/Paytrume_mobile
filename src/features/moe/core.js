'use strict';
/* Moe core — Paytrume approved staging (2026-12-15). Multi-capability:
   one authenticated person can be buyer + seller + provider at once. The
   capability set comes only from the backend's own-record check; unknown,
   missing, inconsistent or non-array sets hide Moe fail-closed. Element
   capabilities are any-of and are NOT authorization — the app/backend still
   enforce ownership and every money/security check. Money never executes
   on voice; saying yes does nothing. */
const DEFAULT_CONFIG = Object.freeze({
  assistantName: null,          // Anthony's decision; no invented brand
  voice: null,                  // Anthony's decision
  trigger: 'mic-button',        // no wake word, no always-on recording
  wakeWord: false,
  learning: false,              // OFF by default; explicit opt-in required
  recordAudio: false,           // raw audio never retained by default
  speechProvider: null,         // interface only, see speech.js
  confidenceFloor: 0.6,
});
const norm = s => String(s||'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
const KNOWN_CAPABILITIES = ['buyer','verified','store_owner','seller','provider_profile','provider'];
/* Strict: array, buyer present, only known values, no duplicates, seller
   implies store_owner, provider implies provider_profile. Else null. */
function normalizeCapabilities(caps){
  if(!Array.isArray(caps)||!caps.includes('buyer')) return null;
  if(caps.some(c=>!KNOWN_CAPABILITIES.includes(c))||new Set(caps).size!==caps.length) return null;
  if(caps.includes('seller')&&!caps.includes('store_owner')) return null;
  if(caps.includes('provider')&&!caps.includes('provider_profile')) return null;
  return KNOWN_CAPABILITIES.filter(c=>caps.includes(c));
}
const ORDINALS = {first:1,second:2,third:3,fourth:4,fifth:5,sixth:6,seventh:7,eighth:8,ninth:9,tenth:10};

function validateRegistry(pack){
  const errors=[], seen=new Set();
  if(!pack||!pack.app||!Array.isArray(pack.elements)) return {ok:false,errors:['pack needs app and elements[]']};
  for(const e of pack.elements){
    if(!e.id||!e.label||!Array.isArray(e.capabilities)||!e.capabilities.length||e.capabilities.some(c=>!KNOWN_CAPABILITIES.includes(c))||'roles' in e) errors.push(`incomplete element ${e.id||e.label||'?'}`);
    if(seen.has(e.id)) errors.push(`duplicate id ${e.id}`); seen.add(e.id);
    if(!['navigate','action','money'].includes(e.type)) errors.push(`bad type ${e.id}`);
    if(e.type==='money'&&e.money!==true) errors.push(`money type without money flag ${e.id}`);
    if(e.money&&e.type!=='money') errors.push(`money flag on non-money type ${e.id}`);
  }
  return {ok:!errors.length,errors,count:pack.elements.length};
}
/* Build check: host supplies tappables found in the app [{id,label,screen}]. */
function coverageCheck(pack,tappables){
  const ids=new Set(pack.elements.map(e=>e.id));
  const labels=new Set(pack.elements.map(e=>norm(e.label)));
  const unregistered=(tappables||[]).filter(t=>!(t.id&&ids.has(t.id))&&!labels.has(norm(t.label)));
  return {ok:unregistered.length===0,registered:pack.elements.length,tappables:(tappables||[]).length,unregistered};
}
function parse(pack,capabilities,utterance,config){
  const caps=normalizeCapabilities(capabilities);
  if(!caps) return {ok:false,reason:'capabilities_unknown',spokenReply:'Moe is not available for this account yet. You can use touch.'};
  const cfg={...DEFAULT_CONFIG,...(config||{})}, text=norm(utterance);
  if(!text) return {ok:false,reason:'empty',spokenReply:'I did not hear anything.'};
  const base={app:pack.app,capabilities:caps,transcript:text,config:{trigger:cfg.trigger,learning:cfg.learning}};
  if(/^(go )?back$/.test(text)) return {...base,ok:true,intent:'back',action:'back',spokenReply:'Going back.'};
  if(/^scroll (down|up)$/.test(text)) return {...base,ok:true,intent:'scroll',action:'scroll',direction:text.split(' ')[1],spokenReply:'Scrolling '+text.split(' ')[1]+'.'};
  if(/^(close|close this|dismiss)$/.test(text)) return {...base,ok:true,intent:'close',action:'close',spokenReply:'Closed.'};
  if(/^(help|what can i say)$/.test(text)) return {...base,ok:true,intent:'help',action:'help',spokenReply:'Ask for a screen, say show me where something is, or say tap and its name.'};
  const nth=text.match(/\b(?:open|tap|select)?\s*(?:the\s+)?(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)(?:\s+one)?\b/)
    || text.match(/\b(?:open|tap|select)\s+(?:number\s+)?(\d{1,2})\b/);
  const highlight=/\b(show me|where is|where do i|point to|highlight|find)\b/.test(text);
  // Element match: longest label/synonym contained in the utterance wins.
  let hits=[];
  for(const e of pack.elements) for(const name of [e.label,...(e.synonyms||[])]) {
    const n=norm(name); if(n && (text===n || text.includes(n))) hits.push({e,score:n.length,name:n});
  }
  if(nth && /^(open|tap|select|show me|highlight)\b/.test(text)){
    const index=ORDINALS[nth[1]]||parseInt(nth[1],10);
    return {...base,ok:true,intent:'open_nth',action:highlight?'highlight_nth':'open_nth',index,spokenReply:(highlight?'Here is':'Opening')+' number '+index+'.'};
  }
  if(!hits.length) return {...base,ok:false,reason:'no_match',spokenReply:'I did not understand that. Try a screen name, or say help.'};
  hits.sort((a,b)=>b.score-a.score);
  const top=hits.filter(h=>h.score===hits[0].score);
  const distinct=[...new Map(top.map(h=>[h.e.id,h.e])).values()];
  const inRole=distinct.filter(e=>e.capabilities.some(c=>caps.includes(c)));
  if(!inRole.length) return {...base,ok:false,reason:'capability_gated',spokenReply:'That is not available for your account.'};
  if(inRole.length>1) return {...base,ok:false,reason:'ambiguous',candidates:inRole.map(e=>e.id),
    spokenReply:'Did you mean '+inRole.map(e=>e.label).join(' or ')+'?'};
  const e=inRole[0];
  if(e.disabled) return {...base,ok:false,reason:'disabled',element:e.id,spokenReply:e.disabledReason||'That is not available yet.'};
  const money=e.money===true;
  return {...base,ok:true,intent:e.id,element:e.id,label:e.label,screen:e.screen||null,handler:e.handler||null,
    unconfirmed:!!e.unconfirmed,money,requiresTapConfirm:money,
    action:highlight?'highlight_element':money?'show_confirmation':e.type==='action'?'execute_action':'navigate',
    spokenReply:highlight?`Here it is. I have highlighted ${e.label}. Tap it when you are ready.`
      :money?`I can open ${e.label}, but you must tap to confirm, with the app's normal security check. Voice alone will not move money.`
      :`Opening ${e.label}.`};
}
/* Executor: host = {navigate,highlight,action,showConfirmation,back,scroll,close,openNth,help,audit}
   Hard invariant: money results can only reach showConfirmation. */
async function execute(result,host,config){
  const cfg={...DEFAULT_CONFIG,...(config||{})};
  if(!result.ok) return {executed:false,reason:result.reason,spokenReply:result.spokenReply};
  const audit={app:result.app,capabilities:result.capabilities,intent:result.intent,action:result.action,at:new Date().toISOString()};
  if(cfg.learning===true && cfg.learningConsent===true) audit.transcript=result.transcript; // else never stored
  if(host.audit) await host.audit(audit);
  if(result.money && result.action!=='show_confirmation' && result.action!=='highlight_element')
    return {executed:false,reason:'money_gate',spokenReply:'Voice alone will not move money.'};
  const fn={navigate:host.navigate,highlight_element:host.highlight,execute_action:host.action,
    show_confirmation:host.showConfirmation,back:host.back,scroll:host.scroll,close:host.close,
    open_nth:host.openNth,highlight_nth:host.highlightNth||host.highlight,help:host.help}[result.action];
  if(!fn) return {executed:false,reason:'no_host_handler',action:result.action,spokenReply:'That is not wired up in this app yet.'};
  await fn(result);
  return {executed:true,action:result.action,spokenReply:result.spokenReply,audit};
}
module.exports={DEFAULT_CONFIG,KNOWN_CAPABILITIES,normalizeCapabilities,norm,validateRegistry,coverageCheck,parse,execute};
