// Большой тест: генераторы вопросов. Работает и в браузере (window.QUIZ), и в node (для проверки).
(function(root){
const R=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const uniq=a=>[...new Set(a)];
const KJ=/[\u4e00-\u9fff々]/;
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
// ── числа ──
const D=['','いち','に','さん','よん','ご','ろく','なな','はち','きゅう'];
const KD=['','一','二','三','四','五','六','七','八','九'];
function r4(n){let s='';const th=Math.floor(n/1000),h=Math.floor(n/100)%10,t=Math.floor(n/10)%10,o=n%10;
  if(th)s+=({1:'せん',3:'さんぜん',8:'はっせん'})[th]||D[th]+'せん';
  if(h)s+=({1:'ひゃく',3:'さんびゃく',6:'ろっぴゃく',8:'はっぴゃく'})[h]||D[h]+'ひゃく';
  if(t)s+=t===1?'じゅう':D[t]+'じゅう';
  if(o)s+=D[o];return s;}
function numKana(n){if(n===0)return 'ゼロ';const m=Math.floor(n/10000),r=n%10000;return (m?r4(m)+'まん':'')+r4(r);}
function k4(n){let s='';[[1000,'千'],[100,'百'],[10,'十']].forEach(([v,k])=>{const d=Math.floor(n/v)%10;if(d)s+=(d===1?'':KD[d])+k;});return s+KD[n%10];}
function numKanji(n){const m=Math.floor(n/10000),r=n%10000;return (m?(m===1?'一':k4(m))+'万':'')+k4(r);}
const fmt=n=>n.toLocaleString('ru-RU').replace(/\u00a0/g,' ');
// типичные ошибки чтения
function numMistakes(k){const W=[['さんびゃく','さんひゃく'],['ろっぴゃく','ろくひゃく'],['はっぴゃく','はちひゃく'],['さんぜん','さんせん'],['はっせん','はちせん'],['ひゃく','いちひゃく'],['よん','し'],['なな','しち'],['きゅう','く'],['いちまん','まん'],['じゅう','いちじゅう']];
  const out=[];W.forEach(([a,b])=>{if(k.includes(a))out.push(k.replace(a,b));});return out;}
// ── время ──
const H=['','いちじ','にじ','さんじ','よじ','ごじ','ろくじ','しちじ','はちじ','くじ','じゅうじ','じゅういちじ','じゅうにじ'];
const MO=['','いっぷん','にふん','さんぷん','よんぷん','ごふん','ろっぷん','ななふん','はっぷん','きゅうふん'];
function minKana(m){if(!m)return '';const t=Math.floor(m/10),o=m%10;const tp=t?(t===1?'じゅう':D[t]+'じゅう'):'';return o?tp+MO[o]:tp.replace(/う$/,'')+'っぷん';}
function timeKana(h,m,half){const ap=h>12?'ごご ':'';const hh=h>12?h-12:h;return ap+H[hh]+(m?(' '+(m===30&&half?'はん':minKana(m))):'');}
function timeMistakes(s){const W=[['よじ','よんじ'],['しちじ','ななじ'],['くじ','きゅうじ'],['っぷん','ふん'],['ぷん','ふん'],['ふん','ぷん'],['いっぷん','いちふん'],['ろっぷん','ろくふん'],['はっぷん','はちふん'],['じゅっぷん','じゅうふん'],['はん','さんじゅっぷん']];
  const o=[];W.forEach(([a,b])=>{if(s.includes(a))o.push(s.replace(a,b));});return o;}
// ── даты ──
const DAYS='ついたち ふつか みっか よっか いつか むいか なのか ようか ここのか とおか じゅういちにち じゅうににち じゅうさんにち じゅうよっか じゅうごにち じゅうろくにち じゅうしちにち じゅうはちにち じゅうくにち はつか にじゅういちにち にじゅうににち にじゅうさんにち にじゅうよっか にじゅうごにち にじゅうろくにち にじゅうしちにち にじゅうはちにち にじゅうくにち さんじゅうにち さんじゅういちにち'.split(' ');
const MON='いちがつ にがつ さんがつ しがつ ごがつ ろくがつ しちがつ はちがつ くがつ じゅうがつ じゅういちがつ じゅうにがつ'.split(' ');
const MRU='январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь'.split(' ');
const MRUg='января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ');
// ── местоположение ──
const THINGS=[['ねこ','Кошка'],['いぬ','Собака'],['ほん','Книга'],['かさ','Зонт'],['とけい','Часы'],['ぼうし','Шапка'],['くつ','Обувь'],['はな','Цветок'],['しゃしん','Фотография'],['ペン','Ручка'],['さいふ','Кошелёк']];
const REFS=[['つくえ','стола','столом','столе'],['いす','стула','стулом','стуле'],['テレビ','телевизора','телевизором','телевизоре'],['かばん','сумки','сумкой','сумке']];
const BLD=[['ぎんこう','Банк','банка','банком'],['としょかん','Библиотека','библиотеки','библиотекой'],['ゆうびんきょく','Почта','почты','почтой'],['スーパー','Супермаркет','супермаркета','супермаркетом'],['びょういん','Больница','больницы','больницей'],['ほんや','Книжный магазин','книжного магазина','книжным магазином'],['ホテル','Гостиница','гостиницы','гостиницей'],['レストラン','Ресторан','ресторана','рестораном'],['コンビニ','Комбини','комбини','комбини']];
const so=w=>/^(с[тчкпв]|со|вс|мн)/.test(w)?'со ':'с ';
const LOCRU={うえ:r=>'на '+r[3],した:r=>'под '+r[2],まえ:r=>'перед '+r[2],うしろ:r=>'за '+r[2],みぎ:r=>'справа от '+r[1],ひだり:r=>'слева от '+r[1],ちかく:r=>'около '+r[1],よこ:r=>'рядом '+so(r[2])+r[2]+' (сбоку)',なか:r=>'в '+r[3],となり:r=>'рядом '+so(r[2])+r[2]};
const LOCRUB={となり:b=>'рядом '+so(b[3])+b[3],まえ:b=>'перед '+b[3],うしろ:b=>'за '+b[3],みぎ:b=>'справа от '+b[2],ひだり:b=>'слева от '+b[2],ちかく:b=>'около '+b[2]};
const LOCMEAN={うえ:'на',した:'под',まえ:'перед',うしろ:'за, сзади',みぎ:'справа',ひだり:'слева',ちかく:'около',よこ:'сбоку (разнородные)',なか:'внутри',となり:'рядом (однородные)',あいだ:'между'};
// ── あります/います ──
const ANIM=[['ねこ','кошка','a'],['いぬ','собака','a'],['こども','ребёнок','p'],['せんせい','учитель','p'],['ともだち','друг','p'],['りゅうがくせい','иностранный студент','p'],['おとうと','младший брат','p'],['いもうと','младшая сестра','p'],['にほんじんの がくせい','японский студент','p'],['おかあさん','мама','p']];
const INAN=[['ほん','книга','s'],['かさ','зонт','s'],['とけい','часы','s'],['じしょ','словарь','s'],['ペン','ручка','s'],['しゃしん','фотография','s'],['さいふ','кошелёк','s'],['テレビ','телевизор','r'],['いす','стул','r'],['つくえ','письменный стол','r'],['バスてい','автобусная остановка','b'],['びょういん','больница','b'],['レストラン','ресторан','b'],['こうえん','парк','b'],['スーパー','супермаркет','b'],['ぎんこう','банк','b'],['コンビニ','комбини','b'],['ほんや','книжный магазин','b']];
const PL={s:[['つくえの うえに','На столе'],['かばんの なかに','В сумке'],['へやに','В комнате']],r:[['へやに','В комнате'],['うちに','Дома']],b:[['あそこに','Вон там'],['うちの ちかくに','Возле дома'],['だいがくの ちかくに','Возле университета']],
  p:[['あそこに','Вон там'],['へやに','В комнате'],['こうえんに','В парке']],a:[['あそこに','Вон там'],['へやに','В комнате'],['つくえの したに','Под столом'],['こうえんに','В парке']]};
const EVENTS=[['テスト','тест'],['にほんごの クラス','урок японского'],['アルバイト','подработка']];
const WK=[['げつようび','в понедельник'],['かようび','во вторник'],['すいようび','в среду'],['もくようび','в четверг'],['きんようび','в пятницу'],['どようび','в субботу'],['あした','завтра']];

const CATS=[
 {id:'words',g:'語',name:'Слова',d:'все 4 словарика, часы, дни, презентации'},
 {id:'verbs',g:'動',name:'Глаголы',d:'группы и формы ます・ません・ました・ませんでした'},
 {id:'particles',g:'助',name:'Частицы',d:'は が を に で へ も と の'},
 {id:'grammar',g:'文',name:'Грамматика',d:'темы и переводы из презентаций'},
 {id:'aruiru',g:'在',name:'あります / います',d:'есть / нет: вещи и живые'},
 {id:'location',g:'位',name:'Где что лежит',d:'うえ・した・まえ・となり …'},
 {id:'numbers',g:'数',name:'Числа и цены',d:'до 万, иены'},
 {id:'time',g:'時',name:'Время',d:'～じ ～ふん, はん'},
 {id:'dates',g:'暦',name:'Дни и месяцы',d:'ついたち, くがつ, らいしゅう'},
 {id:'kanji',g:'漢',name:'Кандзи',d:'一〜万, 円, 時, 目, 口'}];

function makeMC(o){return Object.assign({kind:'mc'},o,{options:shuffle(uniq([o.answer,...o.wrong.filter(x=>x!==o.answer)]).slice(0,4))});}
function fixOpts(q){ // гарантируем 4 варианта и правильный внутри
  const opts=uniq([q.answer,...q.wrong.filter(x=>x!==q.answer)]).slice(0,4);q.options=shuffle(opts);return q;}

function kanaOf(w){const k=KJ.test(w.jp)?w.reading:w.jp;return k.replace(/[～〜（）()]/g,'').replace(/＋neg/,'').trim();}
function wordHTML(w){ // кана крупно + кандзи мелко
  if(w.kind==='kanji')return `<span class="jw"><b>${esc(w.jp)}</b></span>`;
  const k=KJ.test(w.jp);
  if(k)return `<span class="jw"><b>${esc(w.reading||w.jp)}</b><i>${esc(w.jp)}</i></span>`;
  if(w.kanji)return `<span class="jw"><b>${esc(w.jp)}</b><i>${esc(w.kanji)}</i></span>`;
  return `<span class="jw"><b>${esc(w.jp)}</b></span>`;}
function kanaList(xs){const o=[];(xs||[]).forEach(x=>{if(!x)return;o.push(x);o.push(x.replace(/[（(]/g,'').replace(/[）)]/g,''));o.push(x.replace(/[（(][^）)]*[）)]/g,''));});return [...new Set(o.filter(Boolean))];}
function kanjiPool(DATA){return (DATA.kanji&&DATA.kanji.length)?DATA.kanji:DATA.words.filter(w=>w.kind==='kanji');}

function build(DATA,opts){
  const sel=new Set(opts.lessons),typed=opts.typed;const qs={};
  const W=DATA.words.filter(w=>sel.has(w.lesson)||(w.also||[]).some(l=>sel.has(l)));
  const T=DATA.grammar.filter(t=>sel.has(t.lesson)||opts.topic);
  // слова
  qs.words=()=>{const pool=W.filter(w=>w.kind!=='kanji');if(pool.length<4)return null;const w=R(pool);
    const others=shuffle(pool.filter(x=>x!==w&&x.ru!==w.ru));const same=others.filter(x=>x.lesson===w.lesson);const oth=same.length>=3?same:others;
    const mode=typed&&Math.random()<.35?'type':R(['jr','rj']);
    const src=w.lesson+((w.also||[]).length?' · '+w.also.join(', '):'');
    if(mode==='type')return {kind:'type',cat:'words',label:'Напиши каной',prompt:`<div class="qru">${esc(w.ru)}</div>`,answer:kanaOf(w),accept:[w],src,explain:wordHTML(w)};
    if(mode==='jr')return makeMC({cat:'words',label:'Что это значит?',prompt:wordHTML(w),answer:w.ru,wrong:oth.slice(0,3).map(x=>x.ru),src,explain:`${wordHTML(w)} — ${esc(w.ru)}`});
    const lab=x=>KJ.test(x.jp)?`${x.reading} · ${x.jp}`:x.jp;
    return makeMC({cat:'words',jpOpts:true,label:'Как сказать по-японски?',prompt:`<div class="qru">${esc(w.ru)}</div>`,answer:lab(w),wrong:oth.slice(0,3).map(lab),src,explain:`${wordHTML(w)} — ${esc(w.ru)}`});};
  // глаголы
  const V=DATA.verbs.filter(v=>opts.topic||sel.has(v.src==='Презентации'?'Презентации':v.src)||sel.has('Урок 3')&&v.src==='Презентации');
  const FORMS=[['masu','ます — вежливо, наст./буд.'],['masen','ません — вежливое отрицание'],['mashita','ました — прошедшее'],['masendeshita','ませんでした — прошедшее отрицание']];
  function wrongForms(v,f){const k=v.dict;const end=f==='masu'?'ます':f==='masen'?'ません':f==='mashita'?'ました':'ませんでした';const o=[];
    if(v.group===1&&k.endsWith('る'))o.push(k.slice(0,-1)+end);
    if(v.group===2)o.push(k.slice(0,-1)+'り'+end);
    if(v.group===1&&!k.endsWith('る'))o.push(k.slice(0,-1)+end);
    if(v.group===3){o.push(k.slice(0,-2)+(k.endsWith('くる')?'くり':'すり')+end);o.push(k.slice(0,-2)+(k.endsWith('くる')?'こ':'さ')+end);}
    FORMS.forEach(([x])=>{if(x!==f)o.push(v[x]);});return uniq(o).filter(x=>x!==v[f]);}
  const vHTML=v=>`<span class="jw"><b>${v.dict}</b>${v.kanji?`<i>${v.kanji}</i>`:''}</span>`;
  const vTable=v=>`<table class="ft"><tr><td>ます</td><td>${v.masu}</td></tr><tr><td>ません</td><td>${v.masen}</td></tr><tr><td>ました</td><td>${v.mashita}</td></tr><tr><td>ませんでした</td><td>${v.masendeshita}</td></tr></table>`;
  const GN={1:'1 группа (う)',2:'2 группа (る)',3:'3 группа (неправ.)'};
  qs.verbs=(only)=>{if(!V.length)return null;const v=R(V);
    if(!only&&Math.random()<.22)return makeMC({cat:'verbs',label:'Какая группа?',prompt:vHTML(v)+`<div class="qsub">${esc(v.ru)}</div>`,answer:GN[v.group],wrong:Object.values(GN),src:v.src,explain:`${v.dict} → ${v.masu}. ${GN[v.group]}${v.note?' — '+esc(v.note):''}`});
    const fs=only?FORMS.filter(([x])=>only.includes(x)):FORMS;const [f,fname]=R(fs);
    const base={cat:'verbs',label:'Поставь в форму',prompt:vHTML(v)+`<div class="qsub">${esc(v.ru)}</div><div class="qform">→ ${fname}</div>`,answer:v[f],src:v.src,explain:`${GN[v.group]}${v.note?' — '+esc(v.note):''}`+vTable(v)};
    if(typed&&Math.random()<.5){const alt=[{jp:v[f],reading:''}];
      if(v.kanji&&v.group<3)alt.push({jp:v.kanji.slice(0,-1)+v[f].slice(v.dict.length-1),reading:''});
      if(v.kanji&&v.dict==='くる')alt.push({jp:'来'+v[f].slice(1),reading:''});
      else if(v.kanji&&v.group===3)alt.push({jp:v.kanji.replace(/する$/,'')+v[f].slice(v.dict.length-2),reading:''});
      return Object.assign(base,{kind:'type',accept:alt});}
    return makeMC(Object.assign(base,{wrong:shuffle(wrongForms(v,f))}));};
  // авторские вопросы
  const QI=[],TR=[];T.forEach(t=>{t.quiz.forEach(q=>QI.push([t,q]));t.tr.forEach(q=>TR.push([t,q]));});
  const authored=(cat)=>{const pool=QI.filter(([t,q])=>(cat==='particles'?q.cat==='p':q.cat==='g'));const pick=cat==='grammar'&&TR.length&&Math.random()<.45?null:R(pool);
    if(!pick){if(!TR.length&&!pool.length)return null;if(!TR.length)return null;const [t,q]=R(TR);
      return makeMC({cat,jpOpts:true,label:'Выбери правильный перевод',prompt:`<div class="qru">${esc(q.ru)}</div>`,answer:q.jp,wrong:shuffle(q.o),src:t.lesson+' · '+t.title,explain:`<b class="jp-s">${esc(q.jp)}</b>`});}
    if(!pick)return null;const [t,q]=pick;
    return makeMC({cat,jpOpts:/[ぁ-ゟ゠-ヿ]/.test(q.a),label:cat==='particles'?'Вставь частицу':'Выбери вариант',prompt:`<div class="qjp">${esc(q.q).replace(/＿＿/g,'<u>　　</u>')}</div>${q.ru?`<div class="qsub">${esc(q.ru)}</div>`:''}`,answer:q.a,wrong:shuffle(q.o),src:t.lesson+' · '+t.title,explain:esc(q.ex)});};
  qs.particles=()=>QI.some(([t,q])=>q.cat==='p')?authored('particles'):null;
  qs.grammar=()=>(QI.some(([t,q])=>q.cat==='g')||TR.length)?authored('grammar'):null;
  // あります/います
  qs.aruiru=()=>{const neg=Math.random()<.35;
    if(Math.random()<.2){const [e,er]=R(EVENTS),[d,dr]=R(WK);const a=neg?'ありません':'あります';
      return makeMC({cat:'aruiru',jpOpts:true,label:'あります или います?',prompt:`<div class="qjp">${d}${d==='あした'?'':'に'} ${e}が <u>　　</u>。</div><div class="qsub">${dr[0].toUpperCase()+dr.slice(1)} ${neg?'не будет':'будет'}: ${er}.</div>`,answer:a,wrong:['あります','います','ありません','いません'],src:'Урок 4 · あります・います',explain:'Событие — тоже неодушевлённое: あります / ありません.'});}
    const anim=Math.random()<.5;const [n,nr,cl]=R(anim?ANIM:INAN),[p,pr]=R(PL[cl]);const a=anim?(neg?'いません':'います'):(neg?'ありません':'あります');
    return makeMC({cat:'aruiru',jpOpts:true,label:'あります или います?',prompt:`<div class="qjp">${p} ${n}が <u>　　</u>。</div><div class="qsub">${pr}${neg?' нет: ':' есть '}${nr}.</div>`,answer:a,wrong:['あります','います','ありません','いません'],src:'Урок 4 · あります・います',explain:`${n} — ${anim?'живое → います':'неодушевлённое → あります'}${neg?'; отрицание: '+a:''}.`});};
  // местоположение
  qs.location=()=>{const r=Math.random();
    if(r<.2){const k=R(Object.keys(LOCMEAN));return makeMC({cat:'location',label:'Что значит?',prompt:`<span class="jw"><b>${k}</b></span>`,answer:LOCMEAN[k],wrong:shuffle(Object.keys(LOCMEAN).filter(x=>x!==k)).map(x=>LOCMEAN[x]),src:'Урок 4 · Местоположение',explain:`${k} — ${LOCMEAN[k]}`});}
    if(r<.55){const a=R(BLD),ar=a[1];const rest=shuffle(BLD.filter(x=>x!==a));const b=rest[0];
      if(Math.random()<.3){const c=rest[1];const ans=`${a[0]}は ${b[0]}と ${c[0]}の あいだです。`;
        return makeMC({cat:'location',jpOpts:true,label:'Как сказать по-японски?',prompt:`<div class="qru">${ar} — между ${b[3]} и ${c[3]}.</div>`,answer:ans,wrong:[`${a[0]}は ${b[0]}の ${c[0]}の あいだです。`,`${a[0]}は ${b[0]}と ${c[0]}の となりです。`,`${b[0]}は ${a[0]}と ${c[0]}の あいだです。`],src:'Урок 4 · Местоположение',explain:'A と B の あいだ — между A и B.'});}
      const locs=Object.keys(LOCRUB);const l=R(locs);const ans=`${a[0]}は ${b[0]}の ${l}です。`;
      const wr=shuffle(locs.filter(x=>x!==l)).slice(0,2).map(x=>`${a[0]}は ${b[0]}の ${x}です。`);if(l==='となり')wr.unshift(`${a[0]}は ${b[0]}の よこです。`);else wr.push(`${b[0]}は ${a[0]}の ${l}です。`);
      return makeMC({cat:'location',jpOpts:true,label:'Как сказать по-японски?',prompt:`<div class="qru">${ar} — ${LOCRUB[l](b)}.</div>`,answer:ans,wrong:wr,src:'Урок 4 · Местоположение',explain:`${l} — ${LOCMEAN[l]}. ${l==='となり'?'Два здания — однородные, поэтому となり, а не よこ.':''}`});}
    const [s,sr]=R(THINGS);const ref=R(REFS);const locs=Object.keys(LOCRU).filter(x=>ref[0]==='かばん'?['なか','うえ','よこ','ちかく','まえ','うしろ'].includes(x)&&x!=='となり':x!=='なか'&&x!=='となり');
    const l=R(locs);const ans=`${s}は ${ref[0]}の ${l}です。`;const wr=shuffle(locs.filter(x=>x!==l)).slice(0,2).map(x=>`${s}は ${ref[0]}の ${x}です。`);
    wr.push(l==='よこ'?`${s}は ${ref[0]}の となりです。`:`${ref[0]}は ${s}の ${l}です。`);
    return makeMC({cat:'location',jpOpts:true,label:'Как сказать по-японски?',prompt:`<div class="qru">${sr} — ${LOCRU[l](ref)}.</div>`,answer:ans,wrong:wr,src:'Урок 4 · Местоположение',explain:`${l} — ${LOCMEAN[l]}. Схема: X は Y の ${l} です.${l==='よこ'?' Разнородные предметы — よこ.':''}`});};
  // числа
  qs.numbers=(mode)=>{const r=Math.random();let n;
    if(mode==='num100'||(!mode&&r<.3))n=1+Math.floor(Math.random()*100);
    else n=R([()=>100*(1+Math.floor(Math.random()*9))+10*Math.floor(Math.random()*10),()=>1000*(1+Math.floor(Math.random()*9))+100*Math.floor(Math.random()*10),()=>10000*(1+Math.floor(Math.random()*99))+1000*Math.floor(Math.random()*10),()=>R([300,600,800,3000,8000,650,1800,123000,35000,64500,92340,850,1300,8900])])();
    const k=numKana(n);const yen=n>=100&&Math.random()<.6;const lab=yen?'えん':'';
    const near=uniq([n+R([1,10,100]),Math.max(1,n-R([1,10,100])),n*10,Math.floor(n/10)||n+2,n+R([2,20,200])]).filter(x=>x!==n&&x>0);
    const wrongK=uniq([...numMistakes(k),...near.map(numKana)]).filter(x=>x!==k);
    if(typed&&Math.random()<.35)return {kind:'type',cat:'numbers',label:'Напиши каной',prompt:`<div class="qnum">${yen?'¥':''}${fmt(n)}</div>`,answer:k+lab,accept:[{jp:k+lab,reading:''}],src:'Числа',explain:`${fmt(n)} — ${k}${lab}`};
    if(Math.random()<.5)return makeMC({cat:'numbers',jpOpts:true,label:'Как читается?',prompt:`<div class="qnum">${yen?'¥':''}${fmt(n)}</div>`,answer:k+lab,wrong:shuffle(wrongK).slice(0,3).map(x=>x+lab),src:'Числа',explain:`${fmt(n)} — ${k}${lab}`});
    return makeMC({cat:'numbers',label:'Какое это число?',prompt:`<div class="qjp">${k}${lab}</div>`,answer:(yen?'¥':'')+fmt(n),wrong:shuffle(near).slice(0,3).map(x=>(yen?'¥':'')+fmt(x)),src:'Числа',explain:`${k}${lab} = ${fmt(n)}`});};
  // время
  qs.time=()=>{const h=1+Math.floor(Math.random()*(Math.random()<.3?23:12));const m=R([0,0,30,30,1,3,4,5,6,8,10,15,20,24,26,37,45,48,59]);if(h>23)return qs.time();
    const half=m===30&&Math.random()<.6;const k=timeKana(h,m,half);const disp=`${h}:${String(m).padStart(2,'0')}`;
    const acc=[{jp:k,reading:''}];if(h>12)acc.push({jp:timeKana(h-12,m,half),reading:''});if(m===30)acc.push({jp:timeKana(h,30,!half),reading:''});
    if(typed&&Math.random()<.35)return {kind:'type',cat:'time',label:'Напиши каной',prompt:`<div class="qnum">${disp}</div>`,answer:k,accept:acc,src:'Урок 1 · Время',explain:`${disp} — ${k}${m===30?' (или ～さんじゅっぷん)':''}`};
    let wr=timeMistakes(k);while(wr.length<3){const hh=1+Math.floor(Math.random()*12),mm=R([0,5,10,15,20,30,40,45]);wr.push(timeKana(h>12?hh+12:hh,mm,true));}
    if(Math.random()<.7)return makeMC({cat:'time',jpOpts:true,label:'Который час?',prompt:`<div class="qnum">${disp}</div>`,answer:k,wrong:shuffle(uniq(wr)).filter(x=>x!==k).slice(0,3),src:'Урок 1 · Время',explain:`${disp} — ${k}`});
    const w2=[];while(w2.length<3){const hh=h+R([-1,1,2,0]),mm=R([0,5,10,15,20,30,40,45]);const d=`${Math.max(1,hh)}:${String(mm).padStart(2,'0')}`;if(d!==disp&&!w2.includes(d))w2.push(d);}
    return makeMC({cat:'time',label:'Сколько времени?',prompt:`<div class="qjp">${k}</div>`,answer:disp,wrong:w2,src:'Урок 1 · Время',explain:`${k} = ${disp}`});};
  // даты
  qs.dates=()=>{const r=Math.random();
    if(r<.4){const d=1+Math.floor(Math.random()*31);const k=DAYS[d-1];const wr=uniq([numKana(d)+'にち',DAYS[(d)%31],DAYS[(d+29)%31],d<=10?D[d]+'か':DAYS[(d+5)%31]]).filter(x=>x!==k);
      return makeMC({cat:'dates',jpOpts:true,label:'Как читается число месяца?',prompt:`<div class="qnum">${d}日</div><div class="qsub">${d}-е число</div>`,answer:k,wrong:wr,src:'Дни и месяцы',explain:`${d}日 — ${k}`});}
    if(r<.65){const i=Math.floor(Math.random()*12);const k=MON[i];const wr=uniq([D[i+1]+'がつ'===k?MON[(i+1)%12]:D[i+1]+'がつ',MON[(i+1)%12],MON[(i+11)%12],numKana(i+1)+'げつ']).filter(x=>x!==k);
      return makeMC({cat:'dates',jpOpts:true,label:'Как сказать месяц?',prompt:`<div class="qru">${MRU[i]}</div>`,answer:k,wrong:wr,src:'Дни и месяцы',explain:`${MRU[i]} — ${k}${[3,6,8].includes(i)?' (особое чтение!)':''}`});}
    if(r<.8){const d=1+Math.floor(Math.random()*31),i=Math.floor(Math.random()*12);const k=`${MON[i]} ${DAYS[d-1]}`;
      const wr=uniq([`${MON[i]} ${numKana(d)}にち`,`${MON[(i+1)%12]} ${DAYS[d-1]}`,`${MON[i]} ${DAYS[d%31]}`,`${DAYS[d-1]} ${MON[i]}`]).filter(x=>x!==k);
      return makeMC({cat:'dates',jpOpts:true,label:'Как сказать дату?',prompt:`<div class="qru">${d} ${MRUg[i]}</div>`,answer:k,wrong:wr,src:'Дни и месяцы',explain:`Сначала месяц, потом число: ${k}`});}
    const pool=DATA.words.filter(w=>w.lesson==='Дни и месяцы'&&!w.kind||/曜日/.test(w.jp));const w=R(pool);const oth=shuffle(pool.filter(x=>x!==w)).slice(0,3);
    return makeMC({cat:'dates',label:'Что это значит?',prompt:wordHTML(w),answer:w.ru,wrong:oth.map(x=>x.ru),src:'Дни и месяцы',explain:`${wordHTML(w)} — ${esc(w.ru)}`});};
  // кандзи: значение, чтения, выбор знака, числа прописью
  qs.kanji=()=>{const ks=kanjiPool(DATA);const r=Math.random();const src='Кандзи · презентация урока 3';
    const yomi=k=>[...(k.on||[]),...(k.kun||[])];
    const explain=w=>`${w.jp} — ${esc(w.ru)}`+(w.on&&w.on.length?`; 音: ${w.on.join(' · ')}`:'')+(w.kun&&w.kun.length?`; 訓: ${w.kun.join(' · ')}`:'');
    if(r<.22){const w=R(ks);const oth=shuffle(ks.filter(x=>x!==w)).slice(0,3);
      return makeMC({cat:'kanji',label:'Что значит кандзи?',prompt:`<div class="qkan">${w.jp}</div>`,answer:w.ru,wrong:oth.map(x=>x.ru),src,explain:explain(w)});}
    if(r<.36){const w=R(ks);const oth=shuffle(ks.filter(x=>x!==w)).slice(0,3);
      return makeMC({cat:'kanji',jpOpts:true,label:'Какой иероглиф?',prompt:`<div class="qru">${esc(w.ru)}</div>`,answer:w.jp,wrong:oth.map(x=>x.jp),src,explain:explain(w)});}
    if(r<.52){const withOn=ks.filter(k=>k.on&&k.on.length);const w=R(withOn);const ans=w.on.join(' · ');
      const wr=uniq(shuffle(ks.filter(x=>x!==w&&x.on&&x.on.join(' · ')!==ans)).map(x=>x.on.join(' · ')).concat(ks.filter(x=>x.kun&&x.kun.length).map(x=>x.kun.join(' · ')))).filter(x=>x!==ans).slice(0,3);
      if(typed&&Math.random()<.45){const acc=kanaList(w.on).map(x=>({jp:x,reading:''}));
        return {kind:'type',cat:'kanji',label:'Напиши он-ёми (音読み)',prompt:`<div class="qkan">${w.jp}</div><div class="qsub">${esc(w.ru)}</div>`,answer:w.on[0],accept:acc,src,explain:explain(w)};}
      return makeMC({cat:'kanji',jpOpts:true,label:'Он-ёми (音読み)?',prompt:`<div class="qkan">${w.jp}</div><div class="qsub">${esc(w.ru)}</div>`,answer:ans,wrong:wr,src,explain:explain(w)});}
    if(r<.66){const withKun=ks.filter(k=>k.kun&&k.kun.length);const w=R(withKun);const ans=w.kun.join(' · ');
      const wr=uniq(shuffle(ks.filter(x=>x!==w&&x.kun&&x.kun.join(' · ')!==ans)).map(x=>x.kun.join(' · ')).concat(ks.filter(x=>x.on&&x.on.length).map(x=>x.on.join(' · ')))).filter(x=>x!==ans).slice(0,3);
      if(typed&&Math.random()<.45){const acc=kanaList(w.kun).map(x=>({jp:x,reading:''}));
        return {kind:'type',cat:'kanji',label:'Напиши кун-ёми (訓読み)',prompt:`<div class="qkan">${w.jp}</div><div class="qsub">${esc(w.ru)}</div>`,answer:w.kun[0],accept:acc,src,explain:explain(w)};}
      return makeMC({cat:'kanji',jpOpts:true,label:'Кун-ёми (訓読み)?',prompt:`<div class="qkan">${w.jp}</div><div class="qsub">${esc(w.ru)}</div>`,answer:ans,wrong:wr,src,explain:explain(w)});}
    const n=R([()=>1+Math.floor(Math.random()*99),()=>100*(1+Math.floor(Math.random()*99)),()=>R([650,1800,714000,123000,39000000,65000,3400,850,10000,20000,300,8000,94000]),()=>10000*(1+Math.floor(Math.random()*999))])();
    const kj=numKanji(n);const yen=Math.random()<.5;const near=uniq([n*10,Math.floor(n/10),n+R([1,10,100,1000]),n+R([2,20,200,2000]),Math.max(1,n-R([1,10,100]))]).filter(x=>x!==n&&x>0);
    if(r<.84)return makeMC({cat:'kanji',label:'Сколько это?',prompt:`<div class="qkan sm">${kj}${yen?'円':''}</div><div class="qsub">${numKana(n)}${yen?'えん':''}</div>`,answer:(yen?'¥':'')+fmt(n),wrong:shuffle(near).slice(0,3).map(x=>(yen?'¥':'')+fmt(x)),src:'Кандзи · числа',explain:`${kj}${yen?'円':''} = ${fmt(n)}${yen?' иен':''} (${numKana(n)}${yen?'えん':''})`});
    return makeMC({cat:'kanji',label:'Запиши кандзи',prompt:`<div class="qnum">${yen?'¥':''}${fmt(n)}</div>`,answer:kj+(yen?'円':''),wrong:shuffle(near).slice(0,3).map(x=>numKanji(x)+(yen?'円':'')),src:'Кандзи · числа',explain:`${fmt(n)} = ${kj}${yen?'円':''}`});};
  return qs;}

// Набор вопросов из выбранных категорий (равномерно), без повторов
function make(DATA,opts){const qs=build(DATA,opts);const cats=opts.cats.filter(c=>qs[c]);const out=[];const seen=new Set();let guard=0;
  if(!cats.length)return out;
  while(out.length<opts.count&&guard<opts.count*40){guard++;const c=cats[out.length%cats.length];let q=null;try{q=qs[c]();}catch(e){console.error(e);}
    if(!q){cats.splice(cats.indexOf(c),1);if(!cats.length)break;continue;}
    const key=q.cat+'|'+q.prompt+'|'+q.answer;if(seen.has(key))continue;seen.add(key);if(q.kind==='mc'&&q.options.length<2)continue;out.push(q);}
  return shuffle(out);}
// Тест по одной теме
function topicQuiz(DATA,topic,count,typed){const qs=build(DATA,{lessons:[topic.lesson],typed,topic:true});const out=[];const seen=new Set();
  const gens=[];if(topic.quiz.length||topic.tr.length){const one=Object.assign({},DATA,{grammar:[topic]});const q2=build(one,{lessons:[topic.lesson],typed,topic:true});
    if(topic.quiz.some(q=>q.cat==='p'))gens.push(q2.particles);if(topic.quiz.some(q=>q.cat==='g')||topic.tr.length)gens.push(q2.grammar);}
  const G={num100:()=>qs.numbers('num100'),price:()=>qs.numbers('price'),time:qs.time,vgroup:()=>qs.verbs(),vforms:()=>qs.verbs(),vpast:()=>qs.verbs(['mashita','masendeshita']),aruiru:qs.aruiru,location:qs.location,kanji:qs.kanji,dates:qs.dates};
  if(topic.gen&&G[topic.gen])gens.push(G[topic.gen],G[topic.gen]);
  let guard=0;while(out.length<count&&guard<count*30){guard++;const q=R(gens)();if(!q)continue;const key=q.prompt+'|'+q.answer;if(seen.has(key))continue;seen.add(key);out.push(q);}
  return out;}
const api={CATS,make,topicQuiz,numKana,numKanji,timeKana,minKana,kanaOf,wordHTML,DAYS,MON,esc};
if(typeof module!=='undefined')module.exports=api;else root.QUIZ=api;
})(this);
