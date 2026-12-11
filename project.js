// Explicit project routes only. Unknown layouts pause instead of guessing.
const STEP='mloop-project-step';
function projectRoute(raw){
  const m=String(raw||'').match(/^https:\/\/chatgpt\.com\/g\/(g-p-[A-Za-z0-9_-]+)\/(project|c\/([A-Za-z0-9_-]+))\/?(?:[?#].*)?$/);
  return m?{id:m[1],kind:m[2]==='project'?'home':'chat',url:'https://chatgpt.com/g/'+m[1]+'/'+m[2]}:null;
}
function sameProject(raw,home){const a=projectRoute(raw),b=projectRoute(home);return !!(a&&b&&b.kind==='home'&&a.id===b.id);}
function protocol(token){return '\n\nMLoop project workflow: work only on the authorized task. Before requesting a fresh conversation, save the durable checkpoint in the project-designated storage, re-read it and identify the next unfinished item. Only then end your response with the exact standalone line MLOOP_HANDOVER '+token+'. If all tasks are verified complete, end with MLOOP_DONE '+token+'. If blocked, need human approval or hit a usage limit, end with MLOOP_BLOCKED '+token+'. Otherwise omit these markers. Never use a handover to bypass a service limit. Do not claim checkpoint verification without evidence.';}
function markerFor(role,line,token){if(role!=='assistant')return null;return ['HANDOVER','DONE','BLOCKED'].find(x=>line==='MLOOP_'+x+' '+token)||null;}
function projectPage(expected){
  const visible=e=>e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
  const main=document.querySelector('main');
  if(location.origin+location.pathname.replace(/\/$/,'')!==expected||!main)return {unsafe:true};
  const all=(root,sel)=>Array.from(root.querySelectorAll(sel)).filter(visible);
  const busy=all(document,'[data-testid="stop-button"],[data-testid="composer-stop-button"],button[aria-label="Stop generating" i],button[aria-label="Stop streaming" i],button[aria-label="Stop response" i],form[data-chatgpt-composer] button[aria-label="Stop" i]').length>0;
  const alerts=all(document,'[role="alert"],[role="alertdialog"],[role="dialog"],[data-testid*="rate-limit"],[data-testid*="usage-limit"],[data-testid*="limit-banner"]');
  const limited=alerts.some(e=>/usage limit|rate limit|message limit|limit reached|limit for|try again (?:after|at|later)|too many requests|quota|upgrade to continue|out of messages|you.ve reached|you have reached/i.test(e.innerText||e.textContent||''));
  const modal=all(document,'[role="alertdialog"],[role="dialog"]').length>0;
  const editors=all(main,'#prompt-textarea,[data-testid="prompt-textarea"][contenteditable="true"],form[data-chatgpt-composer] [contenteditable="true"][role="textbox"],form[data-chatgpt-composer] .ProseMirror[contenteditable="true"],form[data-chatgpt-composer] textarea');
  const turns=all(main,'[data-message-author-role="assistant"],[data-message-author-role="user"]');
  const last=turns.at(-1),body=last?.querySelector('.markdown')||last;
  const lines=(body?.innerText||'').trim().split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const lastUser=[...turns].reverse().find(t=>t.getAttribute('data-message-author-role')==='user');
  const e=editors[0];
  const draft=!!e&&!!(e.isContentEditable?(e.innerText||e.textContent||''):e.value||'').trim();
  const attachments=!!main.querySelector('[data-testid="attachment-preview"],[data-testid="composer-attachment"],[data-testid="file-thumbnail"]');
  return {busy,limited,modal,editorCount:editors.length,draft,attachments,turnCount:turns.length,lastRole:last?.getAttribute('data-message-author-role')||null,lastLine:lines.at(-1)||'',lastUser:lastUser?.innerText||''};
}
async function inspectProject(tabId,url){const [v]=await chrome.scripting.executeScript({target:{tabId},func:projectPage,args:[url]});if(!v?.result)throw Error('Project page unavailable');return v.result;}
async function projectLater(r,status,quick=false){
  r.status=status;r.last=Date.now();r.next=quick?Date.now()+30000:((await chrome.alarms.get(ALARM))?.scheduledTime||Date.now()+r.minutes*60000);await put(r);
  if(quick)await chrome.alarms.create(STEP,{delayInMinutes:0.5});
}
async function projectStart(m){
  if((await get())?.active)throw Error('Stop the current run first.');
  const home=projectRoute(String(m.project||'').trim()),tab=await chrome.tabs.get(m.tabId),current=projectRoute(tab.url);
  const minutes=Number(m.minutes),max=Number(m.maxSessions),message=String(m.message||'').trim(),recovery=String(m.recovery||'').trim();
  if(!home||home.kind!=='home'||!current||current.id!==home.id)throw Error('Open the project home or a project-scoped chat and enter its exact project home URL.');
  if(!m.consent||!Number.isInteger(minutes)||minutes<1||minutes>1440||!Number.isInteger(max)||max<1||max>20||!message||message.length>2000||!recovery||recovery.length>12000)throw Error('Confirm consent; enter valid prompts, interval and 1–20 new chats.');
  const r={mode:'project',active:true,tabId:tab.id,url:current.url,project:home.url,minutes,message,recovery,maxSessions:max,newChats:0,token:crypto.randomUUID(),count:0,phase:current.kind==='home'?'seed':'chat',history:current.kind==='chat'?[current.url]:[],tries:0,status:'Project mode started',next:Date.now()+minutes*60000};
  await chrome.alarms.clear(ALARM);await chrome.alarms.clear(STEP);await put(r);
  await chrome.alarms.create(ALARM,{delayInMinutes:minutes,periodInMinutes:minutes});await chrome.action.setBadgeBackgroundColor({color:'#177e62'});await chrome.action.setBadgeText({text:'P'});
  if(r.phase==='seed')await projectLater(r,'Waiting to start project conversation',true);
}
async function projectTick(r){
  if(['opening','sending-seed','sending-followup'].includes(r.phase))return stop('Paused: interrupted action; inspect the chat before restarting.');
  let tab;try{tab=await chrome.tabs.get(r.tabId);}catch{return stop('Stopped: project tab closed');}
  const route=projectRoute(tab.url);
  if(!route||!sameProject(tab.url,r.project))return stop('Paused: project membership could not be verified.');
  if(r.phase==='chat'&&route.url!==r.url)return stop('Paused: project conversation changed.');
  if(r.phase==='seed'&&route.kind!=='home')return stop('Paused: expected project home, not an existing conversation.');
  if(tab.status==='loading'){if(++r.tries>5)return stop('Paused: project page did not load.');return projectLater(r,'Waiting for project page',r.phase!=='chat');}
  const p=await inspectProject(r.tabId,route.url);
  if(p.limited)return stop('Paused: visible usage limit; wait for normal availability.');
  if(p.modal)return stop('Paused: dialog or approval may need attention.');
  if(p.unsafe)return stop('Paused: unable to verify project page.');
  if(r.phase==='confirm'){
    const norm=s=>String(s||'').replace(/\s+/g,' ').trim();
    if(route.kind!=='chat'||r.history.includes(route.url)||norm(p.lastUser)!==norm(r.recovery+protocol(r.token))){
      if(++r.tries>5)return stop('Paused: new project conversation or recovery message not verified; do not resend blindly.');
      return projectLater(r,'Verifying new project conversation and recovery message',true);
    }
    r.url=route.url;r.history.push(route.url);r.phase='chat';r.tries=0;r.count++;
    return projectLater(r,'New project chat verified; continuing on schedule');
  }
  if(p.busy)return projectLater(r,'Skipped: ChatGPT is responding');
  if(p.draft||p.attachments)return stop('Paused: unsent draft or attachment present.');
  if(p.editorCount!==1)return stop('Paused: exactly one project composer could not be verified.');
  if(r.phase==='seed'){
    if(p.turnCount!==0)return stop('Paused: project home is not an empty new-chat composer.');
    r.phase='sending-seed';await put(r);
    const [out]=await chrome.scripting.executeScript({target:{tabId:r.tabId},func:sendPrompt,args:[r.recovery+protocol(r.token),route.url,true]});
    if(!out?.result?.startsWith('Sent:'))return stop('Paused: recovery send uncertain: '+(out?.result||'no result'));
    r.phase='confirm';r.tries=0;return projectLater(r,'Recovery sent; verifying project chat',true);
  }
  const marker=markerFor(p.lastRole,p.lastLine,r.token);
  if(marker==='DONE')return stop('Stopped: assistant reported verified completion.');
  if(marker==='BLOCKED')return stop('Paused: assistant reported a blocker or limit.');
  if(marker==='HANDOVER'){
    if(r.newChats>=r.maxSessions)return stop('Stopped: maximum new conversations reached.');
    r.phase='opening';await put(r);
    const created=await chrome.tabs.create({url:r.project,active:true});
    if(!Number.isInteger(created.id))return stop('Paused: new tab could not be verified.');
    r.tabId=created.id;r.url=r.project;r.newChats++;r.token=crypto.randomUUID();r.phase='seed';r.tries=0;
    return projectLater(r,'Checkpoint handover reported; opened project home',true);
  }
  if(p.lastRole!=='assistant'){
    if(++r.tries>3)return stop('Paused: no completed assistant response could be verified.');
    return projectLater(r,'Waiting for a completed assistant response');
  }
  r.tries=0;r.phase='sending-followup';await put(r);
  const [out]=await chrome.scripting.executeScript({target:{tabId:r.tabId},func:sendPrompt,args:[r.message+protocol(r.token),route.url,true]});
  if(!out?.result?.startsWith('Sent:'))return stop('Paused: follow-up send uncertain: '+(out?.result||'no result'));
  r.phase='chat';r.count++;return projectLater(r,'Follow-up submitted; awaiting response');
}
