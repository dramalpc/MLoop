importScripts('project.js');
const ALARM = 'amcontinue';
const get = async () => (await chrome.storage.session.get('run')).run || null;
const put = async run => chrome.storage.session.set({run});
function target(url) {
  try { const u=new URL(url); return u.origin==='https://chatgpt.com' && /\/c\/[^/]+\/?$/.test(u.pathname) ? u.origin+u.pathname.replace(/\/$/,'') : null; } catch { return null; }
}
// Injected only on a scheduled tick; no external network calls or chat history collection.
async function sendPrompt(message, expected, projectMode=false) {
  const same=()=>location.origin+location.pathname.replace(/\/$/,'')===expected;
  const visible=e=>e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
  const pick=(sel,root=document)=>Array.from(root.querySelectorAll(sel)).find(visible);
  const busy=()=>pick('[data-testid="stop-button"],[data-testid="composer-stop-button"],button[aria-label="Stop generating" i],button[aria-label="Stop streaming" i],button[aria-label="Stop response" i],form[data-chatgpt-composer] button[aria-label="Stop" i]');
  const e=pick('#prompt-textarea,[data-testid="prompt-textarea"][contenteditable="true"],form[data-chatgpt-composer] [contenteditable="true"][role="textbox"],form[data-chatgpt-composer] .ProseMirror[contenteditable="true"],form[data-chatgpt-composer] textarea,[contenteditable="true"][data-lexical-editor="true"]');
  if(!same())return 'Skipped: conversation changed';
  const blocked=()=>projectMode&&Array.from(document.querySelectorAll('[role="alert"],[role="alertdialog"],[role="dialog"],[data-testid*="rate-limit"],[data-testid*="usage-limit"]')).filter(visible).some(x=>x.matches('[role="dialog"],[role="alertdialog"]')||/usage limit|rate limit|message limit|limit reached|try again (?:after|at|later)|too many requests|quota|upgrade to continue|out of messages|you.ve reached/i.test(x.innerText||''));
  if(blocked())return 'Skipped: limit or dialog';
  if(projectMode&&(!e||!document.querySelector('main')?.contains(e)))return 'Skipped: project composer not verified';
  if(busy())return 'Skipped: ChatGPT is responding';
  if(!e||(!e.isContentEditable&&!['TEXTAREA','INPUT'].includes(e.tagName)))return 'Skipped: message box not found. Refresh ChatGPT.';
  const read=()=> (e.isContentEditable ? (e.innerText||e.textContent||'') : e.value).trim();
  if(read())return 'Skipped: unsent draft present';
  const form=e.closest('form');
  if(form&&form.querySelector('[data-testid="attachment-preview"],[data-testid="composer-attachment"], [data-testid="file-thumbnail"]'))return 'Skipped: attachment present';
  const btn=()=>pick('button[data-testid="send-button"],button#composer-submit-button[aria-label="Send message" i],button#composer-submit-button[aria-label="Send prompt" i],button[aria-label="Send message" i],button[aria-label="Send prompt" i]') || (!projectMode&&form&&pick('button[aria-label="Send" i],button[type="submit"]',form));
  const enabled=b=>b&&!b.disabled&&b.getAttribute('aria-disabled')!=='true';
  if(enabled(btn()))return 'Skipped: send already enabled; inspect composer';
  e.focus();
  if(e.isContentEditable){
    const range=document.createRange();range.selectNodeContents(e);range.collapse(false);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);
    document.execCommand('insertText',false,message);
    if(!read()){
      e.dispatchEvent(new InputEvent('beforeinput',{bubbles:true,cancelable:true,inputType:'insertText',data:message}));
      if(!read()){e.textContent=message;e.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:message}));}
    }
  }else{
    const proto=e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto,'value').set.call(e,message);
    e.dispatchEvent(new Event('input',{bubbles:true}));
  }
  const normalize=v=>v.replace(/\s+/g,' ').trim();
  let b;for(let i=0;i<20;i++){if(!same()||busy()||blocked())return 'Not sent: chat changed, busy or blocked';b=btn();if(enabled(b)&&normalize(read())===normalize(message))break;await new Promise(r=>setTimeout(r,150));}
  if(!same()||busy()||blocked()||!enabled(b)||normalize(read())!==normalize(message))return 'Not sent: message insertion or Send button failed; inspect the chat draft';
  b.click();
  for(let i=0;i<25;i++){await new Promise(r=>setTimeout(r,160));if(!read())return 'Sent: composer cleared';if(!same())break;}
  return 'Not confirmed: Send clicked but draft remains. Do not resend blindly.';
}
let chain=Promise.resolve();
function serial(fn) { const task=chain.then(fn); chain=task.catch(()=>{}); return task; }
async function stop(reason) {
  await chrome.alarms.clear(ALARM);await chrome.alarms.clear(STEP);
  const r=await get(); if(r) {r.active=false;r.status=reason;r.next=null;await put(r);} await chrome.action.setBadgeText({text:''});
}
chrome.runtime.onMessage.addListener((m,s,reply)=>{
  if(s.id!==chrome.runtime.id || s.url!==chrome.runtime.getURL('popup.html')) return;
  serial(async()=>{
    if(m.type==='startProject'){await projectStart(m);}
    else if(m.type==='start') {
      if((await get())?.active)throw Error('Stop the current run first.');
      const minutes=Number(m.minutes), message=String(m.message||'').trim();
      if(!Number.isInteger(minutes)||minutes<1||minutes>1440||!message||message.length>2000) throw Error('Enter 1–1440 minutes and a nonempty message.');
      const tab=await chrome.tabs.get(m.tabId), url=target(tab.url);
      if(!url) throw Error('Open an existing ChatGPT conversation first.');
      await chrome.alarms.clear(ALARM);
      const r={active:true,tabId:tab.id,url,minutes,message,count:0,status:'Running; waiting for first interval',next:Date.now()+minutes*60000};
      await put(r); await chrome.alarms.create(ALARM,{delayInMinutes:minutes,periodInMinutes:minutes});
      await chrome.action.setBadgeBackgroundColor({color:'#177e62'});await chrome.action.setBadgeText({text:'ON'});
    } else if(m.type==='stop') await stop('Stopped manually');
    else if(m.type==='sendNow') {if(!(await get())?.active)throw Error('Start first.');await tick();}
    else if(m.type!=='status') throw Error('Unknown command');
    return {ok:true,run:await get()};
  }).then(reply,e=>reply({ok:false,error:e.message}));return true;
});
async function tick(){
  const r=await get();if(!r?.active)return;
  if(r.mode==='project'){try{await projectTick(r);}catch(e){await stop('Paused: project operation failed: '+e.message);}return;}
  let tab;try{tab=await chrome.tabs.get(r.tabId);}catch{await stop('Stopped: tab closed');return;}
  if(target(tab.url)!==r.url){await stop('Stopped: conversation changed');return;}
  try{const [out]=await chrome.scripting.executeScript({target:{tabId:r.tabId},func:sendPrompt,args:[r.message,r.url]});r.status=out?.result||'Skipped: no page response';if(r.status.startsWith('Sent:'))r.count++;}catch(e){r.status='Injection failed: '+e.message;}
  r.last=Date.now();r.next=(await chrome.alarms.get(ALARM))?.scheduledTime||Date.now()+r.minutes*60000;await put(r);
}
chrome.alarms.onAlarm.addListener(a=>{if(a.name===ALARM||a.name===STEP)serial(async()=>{if(a.name===STEP){const r=await get();if(r?.mode!=='project'||!r.active||!['seed','confirm'].includes(r.phase))return;}await tick();}).catch(console.error);});
chrome.tabs.onRemoved.addListener(id=>{serial(async()=>{const r=await get();if(r?.active&&r.tabId===id)await stop('Stopped: tab closed');}).catch(console.error);});
chrome.tabs.onUpdated.addListener((id,change)=>{if(!change.url)return;serial(async()=>{const r=await get();if(!r?.active||r.tabId!==id)return;
  if(r.mode==='project'){let current;try{current=await chrome.tabs.get(id);}catch{return stop('Stopped: project tab closed');}
  const route=projectRoute(current.url);
  if(!route||!sameProject(current.url,r.project)||(r.phase==='chat'&&route.url!==r.url)||(r.phase==='seed'&&route.kind!=='home'))await stop('Paused: project tab navigated outside authorized state.');
  }else if(target(change.url)!==r.url)await stop('Stopped: conversation changed');}).catch(console.error);});
chrome.runtime.onStartup.addListener(()=>{serial(()=>stop('Stopped: browser restarted')).catch(console.error);});
