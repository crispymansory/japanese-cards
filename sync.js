// Аккаунт и синхронизация прогресса с cards.yugen.school.
// Без входа всё работает как раньше (localStorage). После входа каждое изменение через ~1.5 с
// отправляется на сервер; сервер сливает его со своей копией (merge.js) и возвращает итог.
(function(){
const HOME='https://cards.yugen.school/';
const PAGES=/github\.io$/.test(location.hostname);  // старая копия на GitHub Pages — без сервера
const AK='zauch-account-v1';
let acc=Object.assign({user:null,owner:null,lastSync:0,pending:false},JSON.parse(localStorage.getItem(AK)||'{}'));
const saveAcc=()=>localStorage.setItem(AK,JSON.stringify(acc));
let timer=null,busy=false,again=false,loops=0,status=acc.user?'idle':'out',err='',mode='login';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

async function req(method,path,body){
  const r=await fetch('/api'+path,{method,credentials:'same-origin',cache:'no-store',
    headers:body?{'content-type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
  let j={};try{j=await r.json();}catch(e){}
  if(!r.ok){const e=new Error(j.error||('Ошибка сервера ('+r.status+')'));e.status=r.status;throw e;}
  return j;}

function changed(){if(!acc.user||PAGES)return;acc.pending=true;saveAcc();clearTimeout(timer);timer=setTimeout(sync,1500);paint();}

async function sync(){
  if(!acc.user||PAGES)return;if(busy){again=true;return;}
  busy=true;status='sync';paint();clearTimeout(timer);
  try{
    const r=await req('PUT','/progress',{state:getState()});
    const merged=MERGE.merge(getState(),r.state);   // getState() — вдруг что-то изменилось, пока ждали ответ
    if(!MERGE.same(merged,MERGE.normalize(getState())))applyState(merged);
    acc.pending=!MERGE.same(merged,MERGE.normalize(r.state));acc.lastSync=Date.now();status='ok';err='';
    if(acc.pending&&loops<3){again=true;loops++;}else loops=0;
  }catch(e){
    if(e.status===401){acc.user=null;status='out';err='Сессия закончилась — войди ещё раз. Прогресс на устройстве сохранён.';}
    else{status='offline';err=navigator.onLine?'Сервер не отвечает — отправлю позже':'Нет сети — отправлю, когда появится';}
  }finally{busy=false;saveAcc();paint();if(again){again=false;setTimeout(sync,400);}}}

async function enter(kind,username,password){
  const r=await req('POST','/'+kind,{username,password});
  const srv=await req('GET','/progress');
  const local=MERGE.normalize(getState());
  const hasLocal=Object.keys(local.prog).length||local.mistakes.length||local.history.length;
  const prev=acc.owner;acc.user=r.user;
  if(prev&&prev!==r.user&&hasLocal&&!confirm(`На этом устройстве прогресс аккаунта «${prev}».\nДобавить его в «${r.user}»?\n\nОтмена — показать здесь только прогресс «${r.user}».`)){
    applyState(MERGE.merge(MERGE.empty(),srv.state));}
  else applyState(MERGE.merge(local,srv.state));   // первый вход: прогресс устройства вливается в аккаунт
  acc.owner=r.user;acc.lastSync=0;saveAcc();await sync();}

async function logout(){
  try{await req('POST','/logout');}catch(e){}
  acc.user=null;status='out';err='';saveAcc();paint();}

/* перенос прогресса со старой копии на GitHub Pages: всё уходит во фрагменте ссылки (#import=…),
   фрагмент не отправляется на сервер и сразу стирается из адреса */
const b64=u8=>{let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');};
const unb64=t=>{const s=atob(t.replace(/-/g,'+').replace(/_/g,'/'));const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
async function pack(obj){const raw=new TextEncoder().encode(JSON.stringify(obj));
  if(window.CompressionStream){const gz=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());return 'z'+b64(gz);}
  return 'j'+b64(raw);}
async function unpack(t){const u=unb64(t.slice(1));
  const raw=t[0]==='z'?new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()):u;
  return JSON.parse(new TextDecoder().decode(raw));}
async function transfer(){location.href=HOME+'#import='+await pack(getState());}
async function importFromHash(){
  const m=location.hash.match(/^#import=([\w-]+)$/);if(!m)return;
  window.history.replaceState(null,'',location.pathname+location.search);
  try{const st=await unpack(m[1]);applyState(MERGE.merge(getState(),st));changed();
    setTimeout(()=>alert('Прогресс со старой версии перенесён. Войди или создай аккаунт, чтобы он хранился на сервере.'),300);}
  catch(e){alert('Не получилось прочитать перенесённый прогресс.');}}

/* ───── интерфейс ───── */
const timeStr=t=>{if(!t)return '';const d=new Date(t),now=new Date();const hm=d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
  return d.toDateString()===now.toDateString()?'сегодня в '+hm:d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'})+' в '+hm;};
function statusText(){
  if(!acc.user)return '';
  if(status==='sync')return 'Сохраняю…';
  if(status==='offline')return err;
  if(acc.pending)return 'Есть несохранённые изменения';
  return acc.lastSync?'Сохранено '+timeStr(acc.lastSync):'Подключено';}
function paint(){
  const b=$('#acctBtn');
  if(b){b.dataset.state=PAGES?'pages':!acc.user?'out':status==='offline'?'offline':(status==='sync'||acc.pending)?'sync':'ok';
    b.querySelector('.acct-name').textContent=acc.user||'войти';b.title=acc.user?statusText():'Аккаунт';}
  if(document.body.dataset.sec==='account'){const st=$('#acctStatus');if(st&&acc.user)st.textContent=statusText();else if(st)render();}}
function counts(){const s=getState();const n=Object.keys(s.prog).length;
  return `<div class="acct-stats"><div><b>${n}</b><span>карточек<br>с историей</span></div><div><b>${s.history.length}</b><span>тестов<br>в истории</span></div><div><b>${s.mistakes.length}</b><span>вопросов<br>в ошибках</span></div></div>`;}
function render(){
  const el=$('#acctBody');if(!el)return;
  if(PAGES){el.innerHTML=`
    <p class="lede">Эта копия на GitHub Pages хранит прогресс только на этом устройстве. Аккаунты и синхронизация между iPad, телефоном и компьютером работают на <b>cards.yugen.school</b>.</p>
    ${counts()}
    <button class="primary" id="acctTransfer">Перенести прогресс на cards.yugen.school <span class="arr">→</span></button>
    <p class="hint">Откроется новый адрес, и всё, что накоплено здесь, добавится туда. Потом установи оттуда приложение на экран «Домой».</p>`;
    $('#acctTransfer').onclick=transfer;return;}
  if(acc.user){el.innerHTML=`
    <div class="acct-who"><span class="acct-mon">${esc(acc.user.slice(0,1).toUpperCase())}</span><div><b>${esc(acc.user)}</b><small id="acctStatus">${esc(statusText())}</small></div></div>
    ${counts()}
    <div class="rbtns"><button class="primary" id="acctSync">Синхронизировать сейчас</button><button class="ghost" id="acctOut">Выйти</button></div>
    <p class="hint">Прогресс сохраняется автоматически после каждой карточки и теста. Без сети всё продолжает работать и отправится позже. После выхода прогресс остаётся на этом устройстве.</p>`;
    $('#acctSync').onclick=()=>{loops=0;sync();};$('#acctOut').onclick=()=>{if(confirm('Выйти из аккаунта? Прогресс на этом устройстве останется.'))logout();};return;}
  el.innerHTML=`
    <div class="seg two" id="acctMode"><button data-m="login" class="${mode==='login'?'on':''}">Вход</button><button data-m="register" class="${mode==='register'?'on':''}">Новый аккаунт</button></div>
    <form id="acctForm" class="acct-form" autocomplete="on">
      <label><span>Логин</span><input name="username" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" required minlength="3" maxlength="32" pattern="[A-Za-z0-9_.\\-]+" placeholder="латиница, цифры, _ . -"></label>
      <label><span>Пароль</span><input name="password" type="password" autocomplete="${mode==='login'?'current-password':'new-password'}" required minlength="8" maxlength="200" placeholder="${mode==='login'?'':'не короче 8 символов'}"></label>
      ${mode==='register'?'<label><span>Пароль ещё раз</span><input name="password2" type="password" autocomplete="new-password" required minlength="8" maxlength="200"></label>':''}
      <p class="acct-err" id="acctErr">${esc(err)}</p>
      <button class="primary" type="submit">${mode==='login'?'Войти':'Создать аккаунт'} <span class="arr">→</span></button>
    </form>
    <p class="hint">Без входа приложение работает как раньше, прогресс хранится на устройстве. После входа он сохраняется на сервере и одинаков на всех устройствах. Прогресс с этого устройства добавится в аккаунт, ничего не пропадёт.</p>`;
  $('#acctMode').onclick=e=>{const m=e.target.closest('button');if(m){mode=m.dataset.m;err='';render();}};
  $('#acctForm').onsubmit=async e=>{e.preventDefault();const f=e.target,u=f.username.value.trim(),p=f.password.value;
    if(mode==='register'&&p!==f.password2.value){$('#acctErr').textContent='Пароли не совпадают';return;}
    const btn=f.querySelector('button[type=submit]');btn.disabled=true;$('#acctErr').textContent='';
    try{err='';await enter(mode,u,p);render();}catch(x){$('#acctErr').textContent=x.message||'Не получилось';}finally{btn.disabled=false;}};}

async function boot(){
  await importFromHash();paint();
  if(PAGES)return;
  if(acc.user)sync();
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync();else if(acc.pending)sync();});
  addEventListener('online',()=>sync());
  setInterval(()=>{if(document.visibilityState==='visible'&&acc.user)sync();},120000);}

window.Sync={changed,sync,render,boot,paint,get user(){return acc.user;}};
})();
