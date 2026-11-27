// cards.yugen.school — статика PWA + маленький API аккаунтов и прогресса.
// Без внешних зависимостей: node:http, node:sqlite, crypto.scrypt.
'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const MERGE=require('./public/merge.js');

const PORT=+process.env.PORT||3000;
const PUBLIC=path.join(__dirname,'public');
const DB_PATH=process.env.DB_PATH||'/data/cards.db';
const SESSION_DAYS=180,COOKIE='jc_session';
const MAX_BODY=2*1024*1024;

/* ───── база ───── */
fs.mkdirSync(path.dirname(DB_PATH),{recursive:true});
const db=new DatabaseSync(DB_PATH);
db.exec(`PRAGMA journal_mode=WAL;PRAGMA synchronous=NORMAL;PRAGMA foreign_keys=ON;PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,username TEXT NOT NULL UNIQUE COLLATE NOCASE,pass TEXT NOT NULL,created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,created_at INTEGER NOT NULL,expires_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS progress(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,state TEXT NOT NULL,rev INTEGER NOT NULL DEFAULT 0,updated_at INTEGER NOT NULL);`);
const q={
  userByName:db.prepare('SELECT id,username,pass FROM users WHERE username=?'),
  addUser:db.prepare('INSERT INTO users(username,pass,created_at) VALUES(?,?,?)'),
  addSess:db.prepare('INSERT INTO sessions(token_hash,user_id,created_at,expires_at) VALUES(?,?,?,?)'),
  sess:db.prepare('SELECT s.user_id,s.expires_at,u.username FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=?'),
  touchSess:db.prepare('UPDATE sessions SET expires_at=? WHERE token_hash=?'),
  delSess:db.prepare('DELETE FROM sessions WHERE token_hash=?'),
  purgeSess:db.prepare('DELETE FROM sessions WHERE expires_at<?'),
  getProg:db.prepare('SELECT state,rev,updated_at FROM progress WHERE user_id=?'),
  putProg:db.prepare(`INSERT INTO progress(user_id,state,rev,updated_at) VALUES(?,?,1,?)
    ON CONFLICT(user_id) DO UPDATE SET state=excluded.state,rev=progress.rev+1,updated_at=excluded.updated_at`),
};
setInterval(()=>q.purgeSess.run(Date.now()),6*3600e3).unref();

/* ───── пароли: scrypt N=2^15, r=8, p=1 (≈32 МБ на хэш) ───── */
const SC={N:32768,r:8,p:1,maxmem:96*1024*1024};
const scrypt=(pw,salt,o)=>new Promise((res,rej)=>crypto.scrypt(pw,salt,32,o,(e,k)=>e?rej(e):res(k)));
async function hashPw(pw){const salt=crypto.randomBytes(16);const k=await scrypt(pw,salt,SC);
  return `scrypt$${SC.N}$${SC.r}$${SC.p}$${salt.toString('base64')}$${k.toString('base64')}`;}
async function checkPw(pw,stored){try{const [alg,N,r,p,salt,hash]=stored.split('$');if(alg!=='scrypt')return false;
  const k=await scrypt(pw,Buffer.from(salt,'base64'),{N:+N,r:+r,p:+p,maxmem:SC.maxmem});const h=Buffer.from(hash,'base64');
  return h.length===k.length&&crypto.timingSafeEqual(h,k);}catch{return false;}}
let DUMMY;hashPw(crypto.randomBytes(12).toString('hex')).then(h=>DUMMY=h); // одинаковое время ответа для несуществующих логинов

/* ───── ограничение частоты: окно 15 минут ───── */
const buckets=new Map();
function limited(key,max,windowMs=15*60e3){const now=Date.now();let b=buckets.get(key);
  if(!b||b.reset<now){b={n:0,reset:now+windowMs};buckets.set(key,b);}b.n++;return b.n>max;}
setInterval(()=>{const now=Date.now();for(const [k,b] of buckets)if(b.reset<now)buckets.delete(k);},60e3).unref();
let hashing=0; // не больше 4 scrypt одновременно — память сервера ограничена

/* ───── утилиты http ───── */
const sha=t=>crypto.createHash('sha256').update(t).digest('hex');
function send(res,code,obj,headers={}){const body=JSON.stringify(obj);
  res.writeHead(code,{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers});res.end(body);}
function readBody(req){return new Promise((resolve,reject)=>{let size=0;const chunks=[];
  req.on('data',c=>{size+=c.length;if(size>MAX_BODY){reject(Object.assign(new Error('Слишком большой запрос'),{status:413}));req.destroy();}else chunks.push(c);});
  req.on('end',()=>{try{resolve(chunks.length?JSON.parse(Buffer.concat(chunks).toString('utf8')):{});}catch{reject(Object.assign(new Error('Неверный JSON'),{status:400}));}});
  req.on('error',reject);});}
function cookies(req){const out={};(req.headers.cookie||'').split(';').forEach(p=>{const i=p.indexOf('=');if(i>0)out[p.slice(0,i).trim()]=decodeURIComponent(p.slice(i+1).trim());});return out;}
const ip=req=>(req.headers['x-real-ip']||req.socket.remoteAddress||'').toString();
const secure=req=>req.headers['x-forwarded-proto']==='https';
function sessionCookie(req,token,maxAge){
  return `${COOKIE}=${token}; Path=/api; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure(req)?'; Secure':''}`;}
function auth(req){const t=cookies(req)[COOKIE];if(!t||t.length>100)return null;const h=sha(t);const s=q.sess.get(h);
  if(!s)return null;const now=Date.now();if(s.expires_at<now){q.delSess.run(h);return null;}
  if(s.expires_at-now<(SESSION_DAYS-1)*864e5)q.touchSess.run(now+SESSION_DAYS*864e5,h); // скользящий срок
  return {id:s.user_id,username:s.username,token:t};}
function sameOrigin(req){const o=req.headers.origin;if(!o)return true;try{return new URL(o).host===req.headers.host;}catch{return false;}}
function newSession(req,res,user,code=200){const token=crypto.randomBytes(32).toString('base64url');const now=Date.now();
  q.addSess.run(sha(token),user.id,now,now+SESSION_DAYS*864e5);
  send(res,code,{user:user.username},{'set-cookie':sessionCookie(req,token,SESSION_DAYS*86400)});}
const USER_RE=/^[A-Za-z0-9_.-]{3,32}$/;

/* ───── API ───── */
async function api(req,res,p){
  if(req.method!=='GET'&&!sameOrigin(req))return send(res,403,{error:'Запрос с чужого сайта'});
  if(p==='/api/health'&&req.method==='GET'){db.prepare('SELECT 1').get();return send(res,200,{ok:true});}
  if((p==='/api/register'||p==='/api/login')&&req.method==='POST'){
    const reg=p==='/api/register';
    if(limited('ip:'+ip(req),reg?10:30))return send(res,429,{error:'Слишком много попыток. Подожди 15 минут.'});
    const b=await readBody(req);const username=String(b.username||'').trim(),password=String(b.password||'');
    if(!USER_RE.test(username))return send(res,400,{error:'Логин: 3–32 символа, латиница, цифры, _ . -'});
    if(password.length<8||password.length>200)return send(res,400,{error:'Пароль должен быть от 8 до 200 символов'});
    if(!reg&&limited('user:'+username.toLowerCase(),10))return send(res,429,{error:'Слишком много попыток для этого логина. Подожди 15 минут.'});
    if(hashing>=4)return send(res,503,{error:'Сервер занят, попробуй через секунду'});
    hashing++;
    try{
      if(reg){
        if(q.userByName.get(username))return send(res,409,{error:'Такой логин уже занят'});
        const h=await hashPw(password);
        let id;try{id=Number(q.addUser.run(username,h,Date.now()).lastInsertRowid);}catch{return send(res,409,{error:'Такой логин уже занят'});}
        return newSession(req,res,{id,username},201);}
      const u=q.userByName.get(username);
      const ok=await checkPw(password,u?u.pass:(DUMMY||'scrypt$16384$8$1$AAAA$AAAA'));
      if(!u||!ok)return send(res,401,{error:'Неверный логин или пароль'});
      return newSession(req,res,u);
    }finally{hashing--;}}
  if(p==='/api/logout'&&req.method==='POST'){const a=auth(req);if(a)q.delSess.run(sha(a.token));
    return send(res,200,{ok:true},{'set-cookie':sessionCookie(req,'',0)});}
  if(p==='/api/me'&&req.method==='GET'){const a=auth(req);if(!a)return send(res,401,{error:'Не выполнен вход'});return send(res,200,{user:a.username});}
  if(p==='/api/progress'){
    const a=auth(req);if(!a)return send(res,401,{error:'Не выполнен вход'});
    if(req.method==='GET'){const r=q.getProg.get(a.id);return send(res,200,{state:r?JSON.parse(r.state):MERGE.empty(),rev:r?r.rev:0,updatedAt:r?r.updated_at:0});}
    if(req.method==='PUT'){
      if(limited('put:'+a.id,600))return send(res,429,{error:'Слишком часто'});
      const b=await readBody(req);if(!b||typeof b.state!=='object')return send(res,400,{error:'Нет состояния'});
      // транзакция: прочитать → слить → записать, чтобы два устройства не затёрли друг друга
      db.exec('BEGIN IMMEDIATE');
      try{const r=q.getProg.get(a.id);const cur=r?JSON.parse(r.state):MERGE.empty();
        const merged=MERGE.merge(cur,b.state);let rev=r?r.rev:0;
        if(!r||!MERGE.same(merged,MERGE.normalize(cur))){q.putProg.run(a.id,JSON.stringify(merged),Date.now());rev++;}
        db.exec('COMMIT');return send(res,200,{state:merged,rev});}
      catch(e){db.exec('ROLLBACK');throw e;}}}
  return send(res,404,{error:'Не найдено'});}

/* ───── статика ───── */
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
  '.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.webmanifest':'application/manifest+json','.ico':'image/x-icon','.txt':'text/plain; charset=utf-8'};
const cache=new Map();
function file(p){if(cache.has(p))return cache.get(p);let f=null;try{const st=fs.statSync(p);if(st.isFile()){const buf=fs.readFileSync(p);
  f={buf,etag:'"'+crypto.createHash('sha1').update(buf).digest('base64url').slice(0,20)+'"'};}}catch{}cache.set(p,f);return f;}
function serveStatic(req,res,p){
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end();}
  let rel=decodeURIComponent(p);if(rel.endsWith('/'))rel+='index.html';
  const abs=path.normalize(path.join(PUBLIC,rel));
  if(!abs.startsWith(PUBLIC+path.sep)||rel.includes('/server/')||path.basename(abs).startsWith('.')){res.writeHead(404);return res.end();}
  const f=file(abs);if(!f){res.writeHead(404,{'content-type':'text/plain; charset=utf-8'});return res.end('Не найдено');}
  const ext=path.extname(abs);
  const headers={'content-type':TYPES[ext]||'application/octet-stream','etag':f.etag,
    'cache-control':ext==='.woff2'||ext==='.png'?'public, max-age=604800':'no-cache'};
  if(abs.endsWith('sw.js'))headers['service-worker-allowed']='/';
  if(req.headers['if-none-match']===f.etag){res.writeHead(304,headers);return res.end();}
  headers['content-length']=f.buf.length;res.writeHead(200,headers);res.end(req.method==='HEAD'?undefined:f.buf);}

const server=http.createServer(async(req,res)=>{
  res.setHeader('x-content-type-options','nosniff');res.setHeader('referrer-policy','same-origin');
  res.setHeader('x-frame-options','DENY');
  res.setHeader('content-security-policy',"default-src 'self'; style-src 'self' https://fonts.googleapis.com 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; script-src 'self'; connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  let p;try{p=new URL(req.url,'http://x').pathname;}catch{res.writeHead(400);return res.end();}
  try{if(p.startsWith('/api/'))await api(req,res,p);else serveStatic(req,res,p);}
  catch(e){if(!res.headersSent)send(res,e.status||500,{error:e.status?e.message:'Ошибка сервера'});if(!e.status)console.error(e);}});
server.headersTimeout=20e3;server.requestTimeout=30e3;
server.listen(PORT,()=>console.log('cards: listening on',PORT,'db',DB_PATH));
const stop=()=>{server.close();try{db.close();}catch{}process.exit(0);};
process.on('SIGTERM',stop);process.on('SIGINT',stop);
