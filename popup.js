const $=id=>document.getElementById(id);let active=false;
const presets=[1,5,10,15,30,45,60,120];
function showMode(){ $('projectFields').hidden=$('mode').value!=='project'; }
$('mode').addEventListener('change',showMode);
function showCustom(){ $('customInterval').hidden=$('interval').value!=='custom'; }
function restoreMinutes(n){$('minutes').value=n;$('interval').value=presets.includes(Number(n))?String(n):'custom';showCustom();}
$('interval').addEventListener('change',showCustom);
async function command(type,extra={}){const response=await chrome.runtime.sendMessage({type,...extra});if(!response.ok)throw Error(response.error);return response.run;}
function render(r,initial=false){active=!!r?.active;$('badge').textContent=active?'ON':'OFF';$('start').disabled=active;$('stop').disabled=!active;$('test').disabled=!active;$('message').disabled=active;$('minutes').disabled=active;$('interval').disabled=active;$('status').textContent=r?.status||'Ready to start';$('count').textContent=r?.count||0;$('next').textContent=active&&r.next?new Date(r.next).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}):'—';$('last').textContent=r?.last?'Last attempt: '+new Date(r.last).toLocaleTimeString():'';if(initial&&r){$('message').value=r.message;restoreMinutes(r.minutes);$('mode').value=r.mode==='project'?'project':'single';if(r.mode==='project'){$('project').value=r.project;$('recovery').value=r.recovery;$('maxSessions').value=r.maxSessions;$('consent').checked=false;}}showMode();
for(const id of ['mode','project','recovery','maxSessions','consent'])$(id).disabled=active;
$('projectHistory').hidden=r?.mode!=='project';
$('sessionCount').textContent=r?.mode==='project'?'New chats opened: '+r.newChats+' / '+r.maxSessions:'';
$('history').replaceChildren(...(r?.history||[]).map(url=>{const li=document.createElement('li'),a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent=url.split('/').pop();li.append(a);return li;}));}
async function refresh(initial=false){try{render(await command('status'),initial);}catch(e){$('status').textContent=e.message;}}
$('start').addEventListener('click',async()=>{try{$('start').disabled=true;const [tab]=await chrome.tabs.query({active:true,currentWindow:true});const projectMode=$('mode').value==='project';render(await command(projectMode?'startProject':'start',{tabId:tab.id,minutes:$('interval').value==='custom'?$('minutes').value:$('interval').value,message:$('message').value,project:$('project').value,recovery:$('recovery').value,maxSessions:$('maxSessions').value,consent:$('consent').checked}));}catch(e){$('status').textContent=e.message;$('start').disabled=active;}});
$('stop').addEventListener('click',async()=>{try{render(await command('stop'));}catch(e){$('status').textContent=e.message;}});
$('test').addEventListener('click',async()=>{try{$('test').disabled=true;$('status').textContent='Testing send…';render(await command('sendNow'));}catch(e){$('status').textContent=e.message;$('test').disabled=!active;}});
refresh(true);setInterval(()=>{if(active)refresh();},3000);
