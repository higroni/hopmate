import {DURATION,points,verify,RULES_VERSION} from './rules.mjs';
import {levelFor} from './levels.mjs';
const ranked=`WITH best AS (
  SELECT name, name_key, score, level - 1 AS levelsCleared, started,
         ROW_NUMBER() OVER(PARTITION BY name_key ORDER BY score DESC, started ASC, id ASC) AS nr
  FROM rounds WHERE started<=?
), leaders AS (
  SELECT name, name_key, score, levelsCleared,
         ROW_NUMBER() OVER(ORDER BY score DESC, started ASC, name_key ASC) AS rank
  FROM best WHERE nr=1
)`;
function send(body,status=200){return Response.json(body,{status,headers:{'Cache-Control':'no-store'}});}
function state(row,now){return {id:row.id,seed:row.seed,name:row.name,score:row.score,level:row.level,lastAt:row.last_at,serverNow:now,ends:row.started+DURATION};}
export async function gameAPI(request,db,now=Date.now()){
  const origin=request.headers.get('origin');
  if(origin==='https://higroni.github.io'){
    const headers={'Access-Control-Allow-Origin':origin,'Vary':'Origin','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'};
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
    const result=await handleGameRequest(request,db,now);
    for(const [key,value] of Object.entries(headers))result.headers.set(key,value);
    return result;
  }
  if(origin&&origin!==new URL(request.url).origin)return send({error:'Unknown game origin.'},403);
  return handleGameRequest(request,db,now);
}
async function handleGameRequest(request,db,now){
  const {pathname}=new URL(request.url);
  if(pathname==='/api/top'&&request.method==='GET'){
    const rows=await db.prepare(ranked+' SELECT name,score,levelsCleared,rank FROM leaders ORDER BY rank LIMIT 20').bind(now-DURATION).all();
    return send({rows:rows.results});
  }
  if(request.method!=='POST')return send({error:'Unsupported request.'},405);
  const raw=await request.text();
  if(raw.length>10000)return send({error:'The request is too large.'},413);
  let data;try{data=JSON.parse(raw)}catch{return send({error:'Invalid request.'},400)}
  if(!data||typeof data!=='object')return send({error:'Invalid request.'},400);
  if((pathname==='/api/start'||pathname==='/api/level')&&data.rulesVersion!==RULES_VERSION){
    return send({error:'Hopmate has been updated. Refresh the page to play with the new rules.'},409);
  }
  if(pathname==='/api/start'){
    const name=typeof data.name==='string'?data.name.normalize('NFKC').replace(/\s+/g,' ').trim():'';
    if(!name||name.length>18||/[\p{C}]/u.test(name))return send({error:'Enter a nickname between 1 and 18 characters long.'},400);
    const id=crypto.randomUUID(),seed=crypto.getRandomValues(new Uint32Array(1))[0];
    await db.prepare('INSERT INTO rounds(id,name,name_key,seed,started,last_at,score,level) VALUES(?,?,?,?,?,?,0,1)').bind(id,name,name.toLocaleLowerCase('sr'),seed,now,now).run();
    return send(state({id,seed,name,started:now,last_at:now,score:0,level:1},now),201);
  }
  if(!['/api/level','/api/state'].includes(pathname)||typeof data.id!=='string'||data.id.length!==36)return send({error:'Unknown round.'},404);
  let row=await db.prepare('SELECT * FROM rounds WHERE id=?').bind(data.id).first();
  if(!row)return send({error:'Round not found.'},404);
  if(pathname==='/api/level'){
    if(data.level===row.level&&now<row.started+DURATION){
      if(!verify(levelFor(row.seed,row.level),data.path))return send({error:'That route must end on the marked square directly in front of the door.'},400);
      const bonus=points(row.level,now-row.last_at);
      await db.prepare('UPDATE rounds SET score=score+?,level=level+1,last_at=? WHERE id=? AND level=?').bind(bonus,now,row.id,row.level).run();
      row=await db.prepare('SELECT * FROM rounds WHERE id=?').bind(data.id).first();
    }
  }
  const result=state(row,now);
  if(now>=result.ends){
    const entry=await db.prepare(ranked+' SELECT rank,score FROM leaders WHERE name_key=?').bind(now-DURATION,row.name_key).first();
    return send({...result,rank:entry?.rank,best:entry?.score,finished:true});
  }
  return send(result);
}

