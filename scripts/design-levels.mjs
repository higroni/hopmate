import fs from 'node:fs';
import {adjacent,initial,ride,rides,destinations,verify} from '../game/rules.mjs';
let seed=902721;
function random(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);}
const configs=[
  [3,'RQR',1,2],[4,'QRBN',2,3],[6,'RRBNKP',2,4],
  [8,'RNBNKPPQ',3,5],[10,'RNBNKPPBPN',3,6],
  [13,'RNBNKPPBPNKPP',4,7],[16,'NNKBRNPPBKPNPPKP',4,8],[19,'NNPKBRNPPBKPNPPKPKN',5,9]
];
// Breadth-first search keeps independent first choices. Every accepted map has
// two witnessed solutions of different lengths that start with different rides.
function solve(layout,minimum,max){
  const root=initial(layout),answers=[],seen=new Set();let states=[{...root,path:[],first:''}];
  for(let d=1;d<=max;d++){
    let upcoming=[];
    for(const s of states){
      for(const a of rides(s.board,s.pos,s.used)){
        for(const b of destinations(s.board,a)){
          const first=s.first||a+'-'+b;
          const path=[...s.path,[a,b]];
          if(b===layout.goal){
            if(d<minimum)return null;
            if(answers.some(z=>z.path.length!==d&&z.first!==first))return [answers.find(z=>z.path.length!==d&&z.first!==first).path,path];
            if(!answers.some(z=>z.path.length===d&&z.first===first))answers.push({first,path});
            continue;
          }
          const next=ride(s,a,b,layout.forward);
          if(!rides(next.board,b,next.used).length)continue;
          const key=first+'/'+b+'/'+next.board.map((v,i)=>next.used.has(i)?v.toLowerCase():v||'.').join('');
          if(seen.has(key))continue;
          seen.add(key);
          upcoming.push({...next,path,first});
        }
      }
    }
    if(!upcoming.length)break;
    if(upcoming.length>500){
      // Retain a spread of approaches on the deeper search layers.
      for(let i=0;i<500;i++){const j=i+random(upcoming.length-i);[upcoming[i],upcoming[j]]=[upcoming[j],upcoming[i]];}
      upcoming=upcoming.slice(0,500);
    }
    states=upcoming;
  }
  return null;
}
const catalog=[];
for(let tier=0;tier<configs.length;tier++){
  const [count,types,min,max]=configs[tier],group=[];
  for(let attempt=0;group.length<8&&attempt<1200;attempt++){
    const start=56+random(8),goal=random(8),used=new Set([start,goal]),pieces=[];
    const neighbors=Array.from({length:64},(_,i)=>i).filter(i=>adjacent(i,start));
    for(let i=0;i<count;i++){
      let a;do{a=i===0?neighbors[random(neighbors.length)]:random(64);}while(used.has(a)||(types[i%types.length]==='P'&&(a<8||a>=56)));
      used.add(a);pieces.push([a,types[i%types.length]]);
    }
    const layout={start,goal,pieces,forward:-1};
    if(tier===0){const a=pieces[0][0];if(a%8!==goal)continue;}
    const paths=solve(layout,min,max);
    if(!paths)continue;
    if(!paths.every(path=>verify(layout,path)))throw Error('Invalid design');
    group.push({...layout,solutions:paths});
  }
  if(group.length<8)throw Error('Insufficient layouts in tier '+tier);
  catalog.push(group);
  console.log('Tier',tier+1,'validated',group.length,'layouts');
}
fs.writeFileSync(new URL('../game/catalog.json',import.meta.url),JSON.stringify(catalog.map(group=>group.map(({solutions,...layout})=>layout))));
fs.writeFileSync(new URL('./level-proofs.json',import.meta.url),JSON.stringify(catalog.map(group=>group.map(item=>item.solutions))));

