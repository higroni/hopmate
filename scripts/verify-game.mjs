import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import layouts from '../game/catalog.json' with {type:'json'};
import proofs from './level-proofs.json' with {type:'json'};
const catalog=layouts.map((group,i)=>group.map((item,j)=>({...item,solutions:proofs[i][j]})));
import {DURATION,RULES_VERSION,destinations,initial,ride,rides,verify,points} from '../game/rules.mjs';
import {levelFor,difficulty} from '../game/levels.mjs';
import {gameAPI} from '../game/server.mjs';

for(const group of catalog)for(const item of group){
  assert.notEqual(item.solutions[0].length,item.solutions[1].length);
  assert.notDeepEqual(item.solutions[0][0],item.solutions[1][0]);
  for(const path of item.solutions)assert(verify(item,path));
}
function solutions(layout){
  for(const group of catalog)for(const original of group)for(const flip of [true,false]){
    const map=p=>(layout.forward===1?7-(p>>3):p>>3)*8+(flip?7-p%8:p%8);
    if(map(original.start)===layout.start&&map(original.goal)===layout.goal&&JSON.stringify(original.pieces.map(([p,t])=>[map(p),t]))===JSON.stringify(layout.pieces)){
      return original.solutions.map(path=>path.map(([a,b])=>[map(a),map(b)]));
    }
  }
  throw Error('Unmatched level');
}
for(let seed=0;seed<64;seed++)for(let level=1;level<=16;level++){
  const layout=levelFor(seed,level);
  for(const path of solutions(layout))assert(verify(layout,path));
  if(level>1)assert.notEqual(layout.goal,levelFor(seed,level-1).goal);
}
const counts=[3,3,4,4,6,8,8,10,13,13,16,19];
assert.deepEqual(counts.map((_,i)=>levelFor(7,i+1).pieces.length),counts);
assert(counts.slice(0,4).every((_,i)=>difficulty(i+1)==='Beginner'));
assert.equal(difficulty(12),'Grandmaster');
for(let seed=0;seed<64;seed++){
  const shape=layout=>layout.pieces.map(([p,t])=>[layout.forward===1?(7-(p>>3))*8+(p%8):p,t]);
  const key=layout=>JSON.stringify(shape(layout).map(([p,t])=>[Math.min(p%8,7-p%8),p>>3,t]));
  for(const [a,b] of [[1,2],[3,4],[6,7],[9,10],[12,13]]){
    assert.notEqual(key(levelFor(seed,a)),key(levelFor(seed,b)));
  }
}
// The second rook can be used, but the first cannot be boarded again after both rides.
const testMap={start:57,goal:2,forward:-1,pieces:[[50,'R'],[43,'R'],[21,'N']]};
const root=initial(testMap),afterFirst=ride(root,50,42,-1),afterSecond=ride(afterFirst,43,35,-1);
assert.deepEqual([...root.used],[]);
assert(rides(root.board,root.pos,root.used).includes(50));
assert(rides(afterFirst.board,afterFirst.pos,afterFirst.used).includes(43));
assert.deepEqual([...afterSecond.used],[42,35]);
assert(!rides(afterSecond.board,afterSecond.pos,afterSecond.used).includes(42));
assert(!destinations(afterFirst.board,43).includes(41),'Spent rook still blocks the rank');
assert(!verify(testMap,[[50,42],[43,35],[42,2]]),'A geometrically valid win that reuses the first rook must be rejected');
assert(verify(testMap,[[50,2]]));
// Only the square aligned with the door can finish the level, at either board edge.
for(const flip of [false,true]){
  const edge=p=>flip?63-p:p;
  const doorMap={start:edge(57),goal:edge(2),forward:flip?1:-1,
    pieces:[[edge(49),'R'],[edge(50),'R'],[edge(58),'N']]};
  assert(verify(doorMap,[[edge(50),edge(2)]]));
  assert(destinations(initial(doorMap).board,edge(49)).includes(edge(1)));
  assert(!verify(doorMap,[[edge(49),edge(1)]]),'A diagonal approach cannot exit');
}
const board=initial({pieces:[[56,'R'],[48,'P'],[42,'N'],[45,'B'],[37,'P']]}).board;
assert(!destinations(board,56).includes(40));assert(destinations(board,42).includes(25));assert(!destinations(board,45).includes(37));
assert(points(1,1000)>points(1,50000));assert(!verify(levelFor(10,1),[[0,63]]));
const sqlite=new DatabaseSync(':memory:');
sqlite.exec(readFileSync(new URL('../drizzle/0000_graceful_kronos.sql',import.meta.url),'utf8'));
const db={prepare(sql){let s=sqlite.prepare(sql);return {bind(...args){return {first:async()=>s.get(...args),all:async()=>({results:s.all(...args)}),run:async()=>s.run(...args)}}}}};
const origin='https://example.test/api/';
async function call(action,body,time,status=200){
  const r=await gameAPI(new Request(origin+action,{method:body?'POST':'GET',body:body?JSON.stringify({rulesVersion:RULES_VERSION,...body}):undefined}),db,time);
  assert.equal(r.status,status);return r.json();
}
const t=300000;
await call('start',{name:'Old tab',rulesVersion:1},t,409);
const rounds=await Promise.all(['A','B','a'].map(name=>call('start',{name},t,201)));
assert.equal(new Set(rounds.map(r=>r.id)).size,3);
const [a,b]=rounds;
const path=solutions(levelFor(a.seed,1))[0];
await call('level',{id:a.id,level:1,path:[[5,12]]},t+200,400);
await Promise.all([0,1].map(()=>call('level',{id:a.id,level:1,path},t+15000)));
let result=await call('state',{id:a.id},t+20000);assert.equal(result.level,2);assert.equal(result.score,points(1,15000));
assert.equal((await call('state',{id:b.id},t+50000)).score,0);assert.deepEqual((await call('top',null,t+DURATION-1)).rows,[]);
await call('level',{id:b.id,level:1,path:solutions(levelFor(b.seed,1))[1]},t+50000);
const finished=await call('state',{id:a.id},t+DURATION);assert.equal(finished.rank,1);assert.equal(finished.finished,true);
assert.equal((await call('level',{id:a.id,level:2,path:solutions(levelFor(a.seed,2))[0]},t+DURATION+2)).score,finished.score);
let rows=(await call('top',null,t+DURATION)).rows;assert.deepEqual(rows.map(x=>x.name),['A','B']);
assert.deepEqual(rows.map(x=>x.levelsCleared),[1,1]);
await Promise.all(Array.from({length:26},(_,i)=>call('start',{name:'Player '+i},t,201)));
rows=(await call('top',null,t+DURATION)).rows;assert.equal(rows.length,20);assert.deepEqual(rows.map(r=>r.rank),Array.from({length:20},(_,i)=>i+1));
assert(rows.filter(r=>r.score===0).every(r=>r.levelsCleared===0));
console.log('64 maps, 2,048 transformed paths, independent rounds, expiry, duplicate submissions, scores, live ranking and the top-20 limit passed.');

