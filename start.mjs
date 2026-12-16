import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync, readFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {extname, join} from 'node:path';
import {gameAPI} from './game/server.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
mkdirSync(join(root, 'data'), {recursive:true});
const sqlite = new DatabaseSync(join(root, 'data', 'hopmate.sqlite'));
sqlite.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000');
if (!sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='rounds'").get()) {
  sqlite.exec('BEGIN;'+readFileSync(join(root,'drizzle/0000_graceful_kronos.sql'),'utf8')+'COMMIT;');
}
const db = {prepare(sql) {
  const stmt = sqlite.prepare(sql);
  return {bind(...args) {
    return {first:()=>stmt.get(...args), all:()=>({results:stmt.all(...args)}), run:()=>stmt.run(...args)};
  }};
}};
const assets = new Map([['/',join(root,'portable/index.html')],['/game.js',join(root,'portable/game.js')],['/game.css',join(root,'portable/game.css')]]);
function addPublic(dir,prefix) {
  for (const e of readdirSync(dir,{withFileTypes:true})) {
    const path = join(dir,e.name), url = prefix+'/'+e.name;
    if (e.isDirectory()) addPublic(path,url);
    else if (e.isFile()) assets.set(url,path);
  }
}
addPublic(join(root,'public'),'');
const types = {'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.woff':'font/woff','.webp':'image/webp','.svg':'image/svg+xml','.wav':'audio/wav'};
const port = Number(process.env.PORT ?? 8080);
const host = process.env.HOST || '127.0.0.1';
const server = createServer(async (req,res)=>{
  try {
    const url = new URL(req.url,'http://'+req.headers.host);
    if (url.pathname.startsWith('/api/')) {
      const chunks = [];
      let bytes = 0;
      for await (const chunk of req) {
        bytes += chunk.length;
        if(bytes>10000){res.writeHead(413);res.end();return;}
        chunks.push(chunk);
      }
      const request = new Request(url,{method:req.method,headers:req.headers,body:chunks.length?Buffer.concat(chunks):undefined});
      const result = await gameAPI(request,db);
      res.writeHead(result.status,Object.fromEntries(result.headers));
      res.end(await result.text());
      return;
    }
    const file = assets.get(url.pathname);
    if (!file || !['HEAD','GET'].includes(req.method)) {res.writeHead(404);res.end();return;}
    res.writeHead(200,{'Content-Type':types[extname(file)] || 'application/octet-stream'});
    res.end(req.method==='HEAD'?undefined:readFileSync(file));
  } catch (error) {
    console.error(error.message);
    res.writeHead(500,{'Content-Type':'application/json'});
    res.end(JSON.stringify({error:'Game server error.'}));
  }
});
server.listen(port,host,()=>console.log('Hopmate is ready at http://'+host+':'+server.address().port));
