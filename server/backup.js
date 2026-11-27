// Согласованная копия базы (VACUUM INTO) — запускается внутри контейнера скриптом бэкапа.
const {DatabaseSync}=require('node:sqlite');
const out=process.argv[2]||'/data/backup.db';
try{require('fs').unlinkSync(out);}catch{}
const db=new DatabaseSync(process.env.DB_PATH||'/data/cards.db');
db.exec(`VACUUM INTO '${out.replace(/'/g,"''")}'`);db.close();
console.log('ok',out);
