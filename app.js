const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const KEY='zauch-progress-v1',SKEY='zauch-settings-v1',QKEY='zauch-quiz-v1',MKEY='zauch-mistakes-v1',HKEY='zauch-history-v1';
let DATA=null,WORDS=[],LESSONS=[],prog=JSON.parse(localStorage.getItem(KEY)||'{}');
let set=Object.assign({lessons:[],dir:'jr',nNew:15,type:false,auto:false},JSON.parse(localStorage.getItem(SKEY)||'{}'));
let qset=Object.assign({cats:null,lessons:null,count:30,typed:true},JSON.parse(localStorage.getItem(QKEY)||'{}'));
let mistakes=JSON.parse(localStorage.getItem(MKEY)||'[]'),history=JSON.parse(localStorage.getItem(HKEY)||'[]');
let queue=[],cur=null,curDir='jr',flipped=false,practice=false,doneCount=0,total=0;
const id=w=>w.lesson+'|'+w.jp;
const MEKEY='zauch-meta-v1';let meta=Object.assign({setAt:0,qsetAt:0,progResetAt:0,mistakesDone:{}},JSON.parse(localStorage.getItem(MEKEY)||'{}'));
let lastSet=JSON.stringify(set),lastQset=JSON.stringify(qset);
const persist=()=>{localStorage.setItem(KEY,JSON.stringify(prog));localStorage.setItem(SKEY,JSON.stringify(set));localStorage.setItem(QKEY,JSON.stringify(qset));
  localStorage.setItem(MKEY,JSON.stringify(mistakes.slice(-150)));localStorage.setItem(HKEY,JSON.stringify(history.slice(-30)));localStorage.setItem(MEKEY,JSON.stringify(meta));};
const save=()=>{const now=Date.now(),js=JSON.stringify(set),jq=JSON.stringify(qset);
  if(js!==lastSet){meta.setAt=now;lastSet=js;}if(jq!==lastQset){meta.qsetAt=now;lastQset=jq;}
  persist();if(window.Sync)Sync.changed();};
// Состояние целиком — для синхронизации с аккаунтом (см. merge.js, sync.js)
function getState(){return {v:1,prog,progResetAt:meta.progResetAt,set,setAt:meta.setAt,qset,qsetAt:meta.qsetAt,
  mistakes:mistakes.slice(-150),mistakesDone:meta.mistakesDone,history:history.slice(-30)};}
function applyState(st){
  prog=st.prog||{};meta.progResetAt=st.progResetAt||0;meta.mistakesDone=st.mistakesDone||{};
  if(st.set){set=Object.assign({lessons:[],dir:'jr',nNew:15,type:false,auto:false},st.set);meta.setAt=st.setAt||0;}
  if(st.qset){qset=Object.assign({cats:null,lessons:null,count:30,typed:true},st.qset);meta.qsetAt=st.qsetAt||0;}
  if(LESSONS.length){set.lessons=(set.lessons||[]).filter(l=>LESSONS.includes(l));if(!set.lessons.length)set.lessons=[LESSONS[0]];
    if(qset.lessons)qset.lessons=qset.lessons.filter(l=>LESSONS.includes(l));}
  mistakes=st.mistakes||[];history=st.history||[];lastSet=JSON.stringify(set);lastQset=JSON.stringify(qset);persist();
  const sec=document.body.dataset.sec;if(DATA&&['home','stats','qsetup','account'].includes(sec))show(sec,true);}
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const SECTIONS=['home','study','done','stats','qsetup','quiz','qresult','ref','account'];
const TABOF={home:'home',study:'home',done:'home',stats:'stats',qsetup:'qsetup',quiz:'qsetup',qresult:'qsetup',ref:'ref',account:'account'};
function show(sec,keepScroll){if(!['study','done','quiz'].includes(sec))$('#brushFill').style.width='0';SECTIONS.forEach(s=>$('#'+s).hidden=s!==sec);
  $$('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===TABOF[sec]));document.body.dataset.sec=sec;
  if(sec==='home')renderHome();if(sec==='stats')renderStats();if(sec==='qsetup')renderQSetup();if(sec==='ref')renderRef();if(sec==='account'&&window.Sync)Sync.render();if(!keepScroll)window.scrollTo(0,0);}
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(document.body.dataset.sec==='quiz'&&!confirm('Выйти из теста? Прогресс этого теста пропадёт.'))return;show(b.dataset.tab);};
const inLessons=(w,ls)=>ls.includes(w.lesson)||(w.also||[]).some(l=>ls.includes(l));
const countIn=l=>WORDS.filter(w=>inLessons(w,[l])).length;

/* ───────── Карточки (SRS) ───────── */
function selIds(){return WORDS.filter(w=>inLessons(w,set.lessons)).map(id);}
function renderHome(){
  $('#lessons').innerHTML=LESSONS.map(l=>`<button data-l="${l}" class="${set.lessons.includes(l)?'on':''}">${l}<em>${countIn(l)}</em></button>`).join('');
  $$('#dir button').forEach(b=>b.classList.toggle('on',b.dataset.v===set.dir));
  $('#nNew').value=set.nNew;$('#nNewVal').textContent=set.nNew;$('#typeMode').checked=set.type;$('#autoSpeak').checked=set.auto;
  const ids=selIds(),now=Date.now(),due=ids.filter(i=>SRS.isDue(prog[i],now)).length,nw=ids.filter(i=>!prog[i]).length;
  const onlyK=set.lessons.length&&set.lessons.every(l=>l==='Кандзи');
  const unit=onlyK?'Иероглифов':'Карточек';
  $('#summary').textContent=ids.length?`${unit}: ${ids.length} · к повторению: ${due} · новых: ${nw} (сегодня возьмём до ${Math.min(nw,set.nNew)})`:'Выбери хотя бы один источник';}
$('#lessons').onclick=e=>{const b=e.target.closest('button');if(!b)return;const l=b.dataset.l;set.lessons=set.lessons.includes(l)?set.lessons.filter(x=>x!==l):[...set.lessons,l];save();renderHome();};
$('#allLessons').onclick=()=>{set.lessons=set.lessons.length===LESSONS.length?[LESSONS[0]]:LESSONS.slice();save();renderHome();};
$('#dir').onclick=e=>{if(e.target.dataset.v){set.dir=e.target.dataset.v;save();renderHome();}};
$('#nNew').oninput=e=>{set.nNew=+e.target.value;save();renderHome();};
$('#typeMode').onchange=e=>{set.type=e.target.checked;save();};
$('#autoSpeak').onchange=e=>{set.auto=e.target.checked;save();};
const byId={};
function start(pr){practice=pr;const ids=selIds();
  queue=pr?shuffle(ids):SRS.buildSession(ids,prog,set.nNew,Date.now(),shuffle);
  if(!pr)queue=shuffle(queue);
  if(!queue.length){alert(ids.length?'На сегодня всё повторено! Можно увеличить число новых слов или «Повторить всё».':'Выбери источник');return;}
  total=queue.length;doneCount=0;show('study');next();}
$('#startBtn').onclick=()=>start(false);$('#practiceBtn').onclick=()=>start(true);
function cardJp(w){
  if(w.kind==='kanji')return `<div class="stack kface"><div class="jk">${esc(w.jp)}</div></div>`;
  const rdg=(w.reading||'').replace(/／/g,' · ');const kana=/[ぁ-んァ-ヶ]/.test(rdg);
  const ann=w.kanji&&!/[\u4e00-\u9fff]/.test(w.jp)?`<div class="kj-ann">${esc(w.kanji)}</div>`:'';
  return `<div class="stack">${kana?`<div class="rd">${esc(rdg)}</div>`:''}<div class="jp">${esc(w.jp)}</div>${!kana&&rdg?`<div class="rom">${esc(rdg)}</div>`:''}${ann}</div>`;}
function cardRu(w){return `<div class="ru">${esc(w.ru)}</div>`;}
function cardKanjiBack(w){
  const on=(w.on||[]).join(' · '),kun=(w.kun||[]).join(' · ');
  const ex=(w.examples||[]).slice(0,3).map(e=>`<li><b>${esc(e.jp)}</b><i>${esc(e.reading)}</i><span>${esc(e.ru)}</span></li>`).join('');
  return `<div class="kback"><div class="jk sm">${esc(w.jp)}</div><div class="kru">${esc(w.ru)}</div>
    <div class="kyomi">${on?`<span><small>音</small>${esc(on)}</span>`:''}${kun?`<span><small>訓</small>${esc(kun)}</span>`:''}${!on&&!kun&&w.reading?`<span>${esc(w.reading.replace(/／/g,' · '))}</span>`:''}</div>
    ${ex?`<ul class="kex">${ex}</ul>`:''}</div>`;}
function next(){
  if(!queue.length){show('done');$('#doneText').textContent=`Пройдено карточек: ${doneCount}. 頑張って！`;$('#brushFill').style.width='100%';return;}
  cur=byId[queue[0]];curDir=set.dir==='mix'?(Math.random()<.5?'jr':'rj'):set.dir;flipped=false;
  const jpHtml=cardJp(cur),ruHtml=cardRu(cur),back=cur.kind==='kanji'?cardKanjiBack(cur):`<div class="stack">${curDir==='jr'?ruHtml:jpHtml}${cur.verbInfo?`<div class="vi">${cur.verbInfo}</div>`:''}</div>`;
  const c=$('#card');c.style.transition='none';c.classList.remove('flipped');void c.offsetWidth;c.style.transition='';
  $('#front').innerHTML=curDir==='jr'?jpHtml:ruHtml;$('#back').innerHTML=back;
  $('#brushFill').style.width=(doneCount/total*100)+'%';$('#grade').hidden=true;$('#verdict').textContent='';
  const typing=set.type&&curDir==='rj';$('#typeBox').hidden=!typing;$('#answer').value='';
  $('#hint').textContent=typing?'Введи ответ или нажми на карточку':'Нажми на карточку, чтобы перевернуть';
  $('#speakBtn').hidden=curDir==='rj';
  $('#progress').textContent=`${doneCount+1} из ${total}${practice?' · тренировка':''}`;
  if(typing)setTimeout(()=>$('#answer').focus(),50);else if(set.auto&&curDir==='jr')speak();}
function flip(){if(flipped)return;flipped=true;$('#card').classList.add('flipped');$('#grade').hidden=false;$('#speakBtn').hidden=false;$('#hint').textContent='Насколько хорошо вспомнил?';if(set.auto&&curDir==='rj')speak();}
$('#card').onclick=flip;$('#card').onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();flip();}};
function check(){if(flipped)return;const ok=SRS.checkAnswer(cur,$('#answer').value);
  $('#verdict').innerHTML=ok?'<span class="ok">✓ Верно!</span>':'<span class="no">✗ Неверно</span>';flip();}
$('#checkBtn').onclick=check;$('#answer').onkeydown=e=>{if(e.key==='Enter')check();};
$('#grade').onclick=e=>{const g=e.target.dataset.g;if(g===undefined)return;const k=queue.shift();doneCount++;
  if(!practice){prog[k]=SRS.grade(prog[k],+g,Date.now());save();}
  if(+g===0){queue.splice(Math.min(queue.length,3),0,k);total++;}
  next();};
function speakText(t){if(!('speechSynthesis'in window))return;speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';u.rate=.85;
  const v=speechSynthesis.getVoices().find(v=>v.lang&&v.lang.replace('_','-').startsWith('ja'));if(v)u.voice=v;speechSynthesis.speak(u);}
function speak(){if(cur.kind==='kanji'){const k=((cur.kun||[])[0]||(cur.on||[])[0]||cur.jp).replace(/[（(].*/,'');speakText(k);return;}
  speakText(cur.jp.replace(/[～〜]/g,'').replace(/[／\/].*/,'').replace(/[（(].*?[）)]/g,'').replace(/＋.*/,''));}
$('#speakBtn').onclick=e=>{e.stopPropagation();speak();};

/* ───────── Большой тест ───────── */
const CAT=Object.fromEntries(QUIZ.CATS.map(c=>[c.id,c]));
function renderQSetup(){
  if(!qset.cats)qset.cats=QUIZ.CATS.map(c=>c.id);if(!qset.lessons)qset.lessons=LESSONS.slice();
  $('#cats').innerHTML=QUIZ.CATS.map(c=>`<button data-c="${c.id}" class="${qset.cats.includes(c.id)?'on':''}"><span class="cg">${c.g}</span><span class="ct"><b>${c.name}</b><small>${c.d}</small></span><i class="tick"></i></button>`).join('');
  $('#qlessons').innerHTML=LESSONS.map(l=>`<button data-l="${l}" class="${qset.lessons.includes(l)?'on':''}">${l}</button>`).join('');
  $$('#qcount button').forEach(b=>b.classList.toggle('on',+b.dataset.n===qset.count));$('#qtyped').checked=qset.typed;
  const nT=DATA.grammar.filter(t=>qset.lessons.includes(t.lesson)).length,nW=WORDS.filter(w=>inLessons(w,qset.lessons)).length;
  $('#qsummary').textContent=qset.cats.length?`${qset.count} вопросов из ${qset.cats.length} разделов · в выборке ${nW} слов, ${DATA.verbs.length} глаголов, ${nT} тем грамматики`:'Выбери хотя бы один раздел';
  $('#mistakesBtn').hidden=!mistakes.length;$('#mistakesN').textContent=`${mistakes.length} ${plural(mistakes.length,'вопрос','вопроса','вопросов')} из прошлых тестов`;}
const plural=(n,a,b,c)=>{const m=n%10,h=n%100;return m===1&&h!==11?a:m>=2&&m<=4&&(h<10||h>=20)?b:c;};
$('#cats').onclick=e=>{const b=e.target.closest('button');if(!b)return;const c=b.dataset.c;qset.cats=qset.cats.includes(c)?qset.cats.filter(x=>x!==c):[...qset.cats,c];save();renderQSetup();};
$('#allCats').onclick=()=>{qset.cats=qset.cats.length===QUIZ.CATS.length?[]:QUIZ.CATS.map(c=>c.id);save();renderQSetup();};
$('#qlessons').onclick=e=>{const b=e.target.closest('button');if(!b)return;const l=b.dataset.l;qset.lessons=qset.lessons.includes(l)?qset.lessons.filter(x=>x!==l):[...qset.lessons,l];save();renderQSetup();};
$('#allQL').onclick=()=>{qset.lessons=qset.lessons.length===LESSONS.length?[]:LESSONS.slice();save();renderQSetup();};
$('#qcount').onclick=e=>{if(e.target.dataset.n){qset.count=+e.target.dataset.n;save();renderQSetup();}};
$('#qtyped').onchange=e=>{qset.typed=e.target.checked;save();};
let Q={list:[],i:0,res:[],title:'',answered:false};
function runQuiz(list,title){if(!list.length){alert('Не получилось собрать вопросы — выбери больше разделов или уроков.');return;}
  Q={list,i:0,res:[],title,answered:false};show('quiz');renderQ();}
$('#qstart').onclick=()=>{if(!qset.cats.length||!qset.lessons.length){alert('Выбери разделы и уроки');return;}
  runQuiz(QUIZ.make(DATA,{cats:qset.cats.slice(),lessons:qset.lessons,count:qset.count,typed:qset.typed}),'Большой тест');};
$('#mistakesBtn').onclick=()=>runQuiz(shuffle(mistakes).slice(0,30).map(q=>reshuffle(q)),'Работа над ошибками');
const reshuffle=q=>q.kind==='mc'?Object.assign({},q,{options:shuffle(q.options)}):Object.assign({},q);
function renderQ(){const q=Q.list[Q.i];Q.answered=false;const c=CAT[q.cat]||{g:'問',name:''};
  $('#qprog').textContent=`${Q.i+1} / ${Q.list.length}`;$('#brushFill').style.width=(Q.i/Q.list.length*100)+'%';
  const ok=Q.res.filter(r=>r.ok).length;$('#qscore').innerHTML=Q.res.length?`<b>${ok}</b>/${Q.res.length}`:'';
  $('#qglyph').textContent=c.g;$('#qlabel').innerHTML=`${c.name} · ${esc(q.label)}`;
  $('#qprompt').innerHTML=q.prompt;$('#qsrc').textContent=q.src||'';
  const card=$('#qcard');card.classList.remove('good','bad');card.classList.remove('enter');void card.offsetWidth;card.classList.add('enter');
  $('#qfeed').hidden=true;$('#qnext').hidden=true;
  if(q.kind==='mc'){$('#qtype').hidden=true;$('#qopts').hidden=false;
    $('#qopts').className='qopts'+(q.jpOpts?' jp':'')+(q.options.some(o=>o.length>(q.jpOpts?13:24))?' long':'');
    $('#qopts').innerHTML=q.options.map((o,i)=>`<button data-i="${i}"><span class="k">${'ABCD'[i]}</span><span class="t">${fmtOpt(o)}</span></button>`).join('');}
  else{$('#qopts').hidden=true;$('#qtype').hidden=false;$('#qinput').value='';$('#qinput').disabled=false;setTimeout(()=>$('#qinput').focus(),60);}}
const fmtOpt=o=>{const m=String(o).match(/^(.+?) · (.+)$/);return m&&/[\u4e00-\u9fff]/.test(m[2])?`${esc(m[1])}<small>${esc(m[2])}</small>`:esc(o);};
function answer(ok,given){const q=Q.list[Q.i];Q.answered=true;Q.res.push({q,ok,given});
  $('#qcard').classList.add(ok?'good':'bad');
  const ans=q.kind==='type'?q.answer:q.answer;
  $('#qfeed').hidden=false;$('#qfeed').className='qfeed '+(ok?'ok':'no');
  $('#qfeed').innerHTML=`<div class="fv">${ok?'<span class="seal sm ok">正</span> Верно':'<span class="seal sm no">誤</span> Неверно'}</div>${ok?'':`<div class="fa">Правильно: <b>${fmtOpt(ans)}</b>${q.kind==='type'&&given?`<span class="fg">ты написал: ${esc(given)}</span>`:''}</div>`}${q.explain?`<div class="fx">${q.explain}</div>`:''}`;
  const mk=MERGE.mkey(q);if(ok){if(mistakes.some(m=>MERGE.mkey(m)===mk))meta.mistakesDone[mk]=Date.now();mistakes=mistakes.filter(m=>MERGE.mkey(m)!==mk);}
  else{const ex=mistakes.find(m=>MERGE.mkey(m)===mk);if(ex)ex.at=Date.now();else mistakes.push(Object.assign({},q,{at:Date.now()}));}save();
  $('#qnext').hidden=false;$('#qnext').textContent=Q.i+1<Q.list.length?'Дальше':'Результаты';
  const jp=(q.kind==='type'?q.answer:(q.jpOpts?q.answer:''));if(jp&&ok)speakSoft(jp);
  setTimeout(()=>$('#qnext').scrollIntoView({block:'nearest',behavior:'smooth'}),60);}
function speakSoft(t){if(set.auto)speakText(t.replace(/ · .*/,''));}
$('#qopts').onclick=e=>{const b=e.target.closest('button');if(!b||Q.answered)return;const q=Q.list[Q.i];const o=q.options[+b.dataset.i];const ok=o===q.answer;
  $$('#qopts button').forEach((x,i)=>{x.disabled=true;if(q.options[i]===q.answer)x.classList.add('right');});if(!ok)b.classList.add('wrong');answer(ok,o);};
function checkTyped(){if(Q.answered)return;const q=Q.list[Q.i];const v=$('#qinput').value.trim();if(!v)return;
  const ok=(q.accept||[{jp:q.answer,reading:''}]).some(w=>SRS.checkAnswer(w,v));$('#qinput').disabled=true;answer(ok,v);}
$('#qcheck').onclick=checkTyped;$('#qinput').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();Q.answered?nextQ():checkTyped();}};
function nextQ(){Q.i++;if(Q.i>=Q.list.length)return showResult();renderQ();}
$('#qnext').onclick=nextQ;
document.addEventListener('keydown',e=>{if(document.body.dataset.sec!=='quiz')return;const q=Q.list[Q.i];
  if(Q.answered&&(e.key==='Enter'||e.key===' ')&&document.activeElement!==$('#qinput')){e.preventDefault();nextQ();}
  else if(!Q.answered&&q.kind==='mc'&&/^[1-4]$/.test(e.key)){const b=$$('#qopts button')[+e.key-1];if(b)b.click();}});
$('#qquit').onclick=()=>{if(!Q.res.length||confirm('Закончить тест сейчас и посмотреть результат?')){Q.res.length?showResult():show('qsetup');}};
const VERD=[[90,'見事','Великолепно!'],[75,'上手','Очень хорошо'],[55,'良い','Неплохо'],[0,'練習','Есть над чем поработать']];
function showResult(){show('qresult');$('#brushFill').style.width='100%';
  const n=Q.res.length,ok=Q.res.filter(r=>r.ok).length,pct=n?Math.round(ok/n*100):0;const v=VERD.find(x=>pct>=x[0]);
  $('#rpct').textContent=pct+'%';$('#rfrac').textContent=`${ok} из ${n}`;$('#rkanji').textContent=v[1]+' ~ '+Q.title;$('#rtitle').textContent=v[2];
  const bad=Q.res.filter(r=>!r.ok);$('#rsub').textContent=bad.length?`${bad.length} ${plural(bad.length,'ошибка','ошибки','ошибок')} — разбор ниже. Они сохранены в «Работу над ошибками».`:'Ни одной ошибки. 頑張ったね！';
  const C=2*Math.PI*52;$('#rarc').style.strokeDasharray=C;$('#rarc').style.strokeDashoffset=C;requestAnimationFrame(()=>setTimeout(()=>$('#rarc').style.strokeDashoffset=C*(1-pct/100),50));
  const by={};Q.res.forEach(r=>{const c=r.q.cat;by[c]=by[c]||{ok:0,n:0};by[c].n++;if(r.ok)by[c].ok++;});
  $('#rcats').innerHTML=Object.entries(by).map(([c,s])=>`<div class="rc"><span class="cg">${(CAT[c]||{}).g||'問'}</span><span class="rcn">${(CAT[c]||{}).name||c}</span><span class="rcb"><i style="width:${s.ok/s.n*100}%"></i></span><span class="rcv">${s.ok}/${s.n}</span></div>`).join('');
  $('#rretry').hidden=!bad.length;$('#rmh').hidden=!bad.length;
  $('#rmist').innerHTML=bad.map(r=>{const q=r.q;const pr=q.prompt.replace(/class="jw"/g,'class="jw sm"');
    return `<div class="rm"><div class="rmq"><span class="cg sm">${(CAT[q.cat]||{}).g||'問'}</span><div><small>${esc(q.label)}</small><div class="rmp">${pr}</div></div></div>
    <div class="rma"><span class="no">✗ ${esc(r.given||'—')}</span><span class="ok">✓ ${fmtOpt(q.answer)}</span></div>${q.explain?`<div class="rmx">${q.explain}</div>`:''}</div>`;}).join('');
  history.push({t:Date.now(),title:Q.title,n,ok});save();}
$('#rretry').onclick=()=>runQuiz(shuffle(Q.res.filter(r=>!r.ok).map(r=>reshuffle(r.q))),'Повтор ошибок');
$('#rnew').onclick=()=>show('qsetup');

/* ───────── Справочник ───────── */
let refTab='grammar',wsrc='all',openTopic=null;
function renderRef(){$$('#rtabs button').forEach(b=>b.classList.toggle('on',b.dataset.r===refTab));
  $('#refGrammar').hidden=refTab!=='grammar';$('#refWords').hidden=refTab!=='words';$('#refKanji').hidden=refTab!=='kanji';$('#refVerbs').hidden=refTab!=='verbs';
  if(refTab==='grammar')renderGrammar();if(refTab==='words')renderWords();if(refTab==='kanji')renderKanji();if(refTab==='verbs')renderVerbs();}
$('#rtabs').onclick=e=>{if(e.target.dataset.r){refTab=e.target.dataset.r;renderRef();}};
function renderGrammar(){let h='',last='';
  DATA.grammar.forEach(t=>{if(t.lesson!==last){h+=`<div class="lh"><span>${t.lesson.replace('Урок ','第')}${t.lesson.startsWith('Урок')?'課':''}</span>${t.lesson}</div>`;last=t.lesson;}
    const open=openTopic===t.id;const nq=t.quiz.length+t.tr.length+(t.gen?1:0);
    h+=`<article class="gt${open?' open':''}" data-t="${t.id}"><button class="gth"><span class="gg">${t.glyph}</span><span class="gtt"><b>${esc(t.title)}</b><small>${esc(t.summary)}</small></span><span class="chev"></span></button>
    ${open?`<div class="gtb"><ul>${t.points.map(p=>`<li>${esc(p)}</li>`).join('')}</ul>
      ${t.examples.length?`<div class="exs">${t.examples.map(e=>`<div class="ex"><span class="exj">${esc(e.jp)}</span><span class="exr">${esc(e.ru)}</span></div>`).join('')}</div>`:''}
      ${nq?`<button class="primary sm tq" data-tq="${t.id}">Тест по теме</button>`:''}</div>`:''}</article>`;});
  $('#refGrammar').innerHTML=h;}
$('#refGrammar').onclick=e=>{const tq=e.target.closest('[data-tq]');if(tq){const t=DATA.grammar.find(x=>x.id===tq.dataset.tq);runQuiz(QUIZ.topicQuiz(DATA,t,12,qset.typed),t.title);return;}
  const ex=e.target.closest('.exj');if(ex){speakText(ex.textContent);return;}
  const a=e.target.closest('.gth');if(!a)return;const id=a.parentElement.dataset.t;openTopic=openTopic===id?null:id;renderGrammar();
  setTimeout(()=>{const el=document.querySelector(`[data-t="${id}"]`);if(el&&openTopic)el.scrollIntoView({block:'nearest',behavior:'smooth'});},30);};
function renderWords(){const vocab=WORDS.filter(w=>w.kind!=='kanji');const srcs=['all',...LESSONS.filter(l=>l!=='Кандзи')];
  const nAll=vocab.length,nIn=l=>vocab.filter(w=>inLessons(w,[l])).length;
  if(wsrc==='Кандзи')wsrc='all';
  $('#wsrc').innerHTML=srcs.map(s=>`<button data-s="${s}" class="${wsrc===s?'on':''}">${s==='all'?'Все':s}<em>${s==='all'?nAll:nIn(s)}</em></button>`).join('');
  const q=$('#wsearch').value.trim().toLowerCase();const qr=q?SRS.kanaToRomaji(q):'';
  let ws=vocab.filter(w=>wsrc==='all'||inLessons(w,[wsrc]));
  if(q)ws=ws.filter(w=>{const k=QUIZ.kanaOf(w);return w.jp.includes(q)||k.includes(q)||w.ru.toLowerCase().includes(q)||SRS.kanaToRomaji(k).includes(qr)||(w.reading||'').toLowerCase().includes(q)||(w.kanji||'').includes(q);});
  $('#wlist').innerHTML=ws.length?ws.map(w=>{const kj=/[\u4e00-\u9fff]/.test(w.jp);const top=kj?w.reading:'';
    const glyph=kj?w.jp:(w.kanji||'');
    return `<div class="wr" data-say="${esc((kj?w.reading:w.jp).replace(/[～〜（）()＋]|neg/g,''))}"><span class="wj">${top?`<small>${esc(top)}</small>`:''}<b>${esc(w.jp)}</b>${!kj&&glyph?`<i class="wkj">${esc(glyph)}</i>`:''}</span><span class="wru">${esc(w.ru)}</span><span class="wl">${esc(w.lesson)}${(w.also||[]).length?' · '+esc(w.also.join(', ')):''}</span></div>`;}).join(''):'<p class="hint">Ничего не нашлось</p>';}
function renderKanji(){const ks=DATA.kanji||WORDS.filter(w=>w.kind==='kanji');
  $('#kgrid').innerHTML=ks.map(k=>{
    const on=(k.on||[]).join(' · '),kun=(k.kun||[]).join(' · ');
    const ex=(k.examples||[]).map(e=>`<li><b>${esc(e.jp)}</b><i>${esc(e.reading)}</i><span>${esc(e.ru)}</span></li>`).join('');
    return `<article class="kcard" data-say="${esc(((k.kun||[])[0]||(k.on||[])[0]||k.jp).replace(/[（(].*/,''))}">
      <div class="kch">${esc(k.jp)}</div>
      <div class="kmeta"><b>${esc(k.ru)}</b>
        <div class="kyomi">${on?`<span><small>音</small>${esc(on)}</span>`:''}${kun?`<span><small>訓</small>${esc(kun)}</span>`:''}</div>
      </div>
      ${ex?`<ul class="kex">${ex}</ul>`:''}</article>`;}).join('');}
$('#wsrc').onclick=e=>{const b=e.target.closest('button');if(!b)return;wsrc=b.dataset.s;renderWords();};
$('#wsearch').oninput=()=>renderWords();
$('#wlist').onclick=e=>{const r=e.target.closest('.wr');if(r&&r.dataset.say)speakText(r.dataset.say);};
$('#kgrid').onclick=e=>{const r=e.target.closest('.kcard');if(r&&r.dataset.say)speakText(r.dataset.say);};
function renderVerbs(){const G={1:['う','1 группа','последний слог «у» → «и» + ます'],2:['る','2 группа','убираем る + ます'],3:['来','3 группа','くる → きます, する → します']};
  $('#refVerbs').innerHTML=[1,2,3].map(g=>`<div class="vg"><div class="vgh"><span class="gg">${G[g][0]}</span><span><b>${G[g][1]}</b><small>${G[g][2]}</small></span></div>
  <div class="vtw"><table class="vt"><thead><tr><th>Словарная</th><th>ます</th><th>ません</th><th>ました</th><th>ませんでした</th></tr></thead><tbody>
  ${DATA.verbs.filter(v=>v.group===g).map(v=>`<tr><td><b>${v.dict}</b>${v.kanji?`<i>${v.kanji}</i>`:''}<small>${esc(v.ru)}</small>${v.note?`<em>${esc(v.note)}</em>`:''}</td><td>${v.masu}</td><td>${v.masen}</td><td>${v.mashita}</td><td>${v.masendeshita}</td></tr>`).join('')}
  </tbody></table></div></div>`).join('')+`<p class="hint">ある: простое отрицание — ない (ないです); いる «находиться»: いない (いないです).</p>`;}

/* ───────── Прогресс ───────── */
function renderStats(){const now=Date.now();let h='';
  LESSONS.forEach(l=>{const ws=WORDS.filter(w=>inLessons(w,[l])).map(id);const s=ws.map(i=>prog[i]).filter(Boolean);
    const n=ws.length,L=s.filter(p=>p.box>=4).length,S=s.length-L,D=s.filter(p=>SRS.isDue(p,now)).length,pc=x=>(x/n*100).toFixed(1)+'%';
    h+=`<div class="srow"><div class="shead"><b>${l}</b><span>${D?`<em>${D}</em> к повторению · `:''}${n} ${l==='Кандзи'?'иероглифов':'слов'}</span></div>
    <div class="bar"><i class="l" style="width:${pc(L)}"></i><i class="s" style="width:${pc(S)}"></i></div>
    <div class="nums"><span><b>${L}</b>выучено</span><span><b>${S}</b>изучаю</span><span><b>${n-L-S}</b>новые</span></div></div>`;});
  $('#statTable').innerHTML=h;
  const hs=history.slice(-12);$('#qhist').innerHTML=hs.length?`<h3 class="sth">Тесты</h3><div class="hbars">${hs.map(x=>{const p=Math.round(x.ok/x.n*100);return `<div class="hb" title="${x.title}"><i style="height:${Math.max(4,p)}%"></i><span>${p}</span></div>`;}).join('')}</div><p class="hint">Последние ${hs.length} тестов, % верных. Ошибок в копилке: ${mistakes.length}.</p>`:'';}
$('#resetBtn').onclick=()=>{if(confirm('Точно сбросить прогресс карточек?')){prog={};meta.progResetAt=Date.now();save();renderStats();}};
$('#homeBtn').onclick=()=>{if(document.body.dataset.sec==='quiz'&&!confirm('Выйти из теста?'))return;show('home');};$('#againBtn').onclick=()=>show('home');
$('#acctBtn').onclick=()=>{if(['quiz','study'].includes(document.body.dataset.sec)&&!confirm('Прервать и открыть аккаунт?'))return;show('account');};

fetch('data.json').then(r=>r.json()).then(d=>{DATA=d;WORDS=d.words;LESSONS=d.lessons;
  WORDS.forEach(w=>byId[id(w)]=w);if(!set.lessons.length)set.lessons=[LESSONS[0]];
  set.lessons=set.lessons.filter(l=>LESSONS.includes(l));if(qset.lessons)qset.lessons=qset.lessons.filter(l=>LESSONS.includes(l));
  if(window.Sync)Sync.boot();const h=location.hash.slice(1);show(SECTIONS.includes(h)&&!['study','done','quiz','qresult'].includes(h)?h:'home');});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
