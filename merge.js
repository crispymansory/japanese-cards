// Слияние прогресса двух устройств (браузер и сервер используют один и тот же код).
// Правило: ничего не теряется. Карточка — берём более свежее повторение, настройки — последние
// изменённые, ошибки и история тестов — объединяем.
(function(root){
const MAX_MIST=150,MAX_HIST=30,MAX_DONE=600;
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
const arr=x=>Array.isArray(x)?x:[];
const num=x=>typeof x==='number'&&isFinite(x)?x:0;
const mkey=m=>(m&&m.prompt)+'\u0001'+(m&&m.answer);
function stable(x){if(Array.isArray(x))return '['+x.map(stable).join(',')+']';if(x&&typeof x==='object')return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}';return JSON.stringify(x===undefined?null:x);}
// при равных отметках времени выбор не должен зависеть от порядка аргументов
const pick=(x,y)=>stable(x)>=stable(y)?x:y;
function empty(){return {v:1,prog:{},progResetAt:0,set:null,setAt:0,qset:null,qsetAt:0,mistakes:[],mistakesDone:{},history:[]};}
function normalize(s){s=obj(s);
  return {v:1,prog:obj(s.prog),progResetAt:num(s.progResetAt),set:s.set&&typeof s.set==='object'?s.set:null,setAt:num(s.setAt),
    qset:s.qset&&typeof s.qset==='object'?s.qset:null,qsetAt:num(s.qsetAt),mistakes:arr(s.mistakes).filter(m=>m&&typeof m==='object'),
    mistakesDone:obj(s.mistakesDone),history:arr(s.history).filter(h=>h&&typeof h==='object')};}
function newer(x,y){ // true если карточка x свежее y
  const lx=num(x&&x.last),ly=num(y&&y.last);if(lx!==ly)return lx>ly;const sx=num(x&&x.seen),sy=num(y&&y.seen);if(sx!==sy)return sx>sy;return pick(x,y)===x&&stable(x)!==stable(y);}
function merge(a,b){a=normalize(a);b=normalize(b);const r=empty();
  r.progResetAt=Math.max(a.progResetAt,b.progResetAt);
  for(const src of [a.prog,b.prog])for(const k in src){const v=src[k];if(!v||typeof v!=='object')continue;
    if(r.progResetAt&&num(v.last)<r.progResetAt)continue;
    if(!r.prog[k]||newer(v,r.prog[k]))r.prog[k]=v;}
  r.setAt=Math.max(a.setAt,b.setAt);r.set=!a.set?b.set:!b.set?a.set:a.setAt!==b.setAt?(a.setAt>b.setAt?a.set:b.set):pick(a.set,b.set);
  r.qsetAt=Math.max(a.qsetAt,b.qsetAt);r.qset=!a.qset?b.qset:!b.qset?a.qset:a.qsetAt!==b.qsetAt?(a.qsetAt>b.qsetAt?a.qset:b.qset):pick(a.qset,b.qset);
  const done={};for(const d of [a.mistakesDone,b.mistakesDone])for(const k in d)done[k]=Math.max(done[k]||0,num(d[k]));
  const dk=Object.keys(done).sort((x,y)=>done[y]-done[x]||(x<y?-1:1)).slice(0,MAX_DONE);dk.forEach(k=>r.mistakesDone[k]=done[k]);
  const mm=new Map();for(const m of a.mistakes.concat(b.mistakes)){const k=mkey(m),p=mm.get(k);if(!p||num(m.at)>num(p.at)||(num(m.at)===num(p.at)&&pick(m,p)===m))mm.set(k,m);}
  r.mistakes=[...mm.values()].filter(m=>!(done[mkey(m)]>=num(m.at))).sort((x,y)=>num(x.at)-num(y.at)||(stable(x)<stable(y)?-1:1)).slice(-MAX_MIST);
  const hm=new Map();for(const h of a.history.concat(b.history)){const k=num(h.t)+'|'+h.title,p=hm.get(k);hm.set(k,p?pick(p,h):h);}
  r.history=[...hm.values()].sort((x,y)=>num(x.t)-num(y.t)||(stable(x)<stable(y)?-1:1)).slice(-MAX_HIST);
  return r;}
function same(a,b){return stable(a)===stable(b);}
const api={merge,normalize,empty,mkey,same};
if(typeof module!=='undefined')module.exports=api;else root.MERGE=api;
})(this);
