import catalog from './catalog.json' with {type:'json'};
export const DEMO={start:57,goal:2,forward:-1,pieces:[[50,'R'],[17,'N'],[30,'B'],[13,'Q'],[36,'K'],[55,'P']]};
function hash(x){x=Math.imul(x^(x>>>16),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return (x^(x>>>16))>>>0;}
const firstLevel=[1,3,5,6,8,9,11,12];
const labels=['Beginner','Beginner','Explorer','Explorer','Tactician','Tactician','Strategist','Grandmaster'];
function tierFor(level){
  return firstLevel.findLastIndex(start=>level>=start);
}
export function levelFor(seed,level){
  const tier=tierFor(level);
  const group=catalog[tier],pick=hash(seed+level*47);
  // Walk through a seeded permutation of the tier to keep consecutive boards distinct.
  const offset=hash(seed+firstLevel[tier]*47);
  const step=(offset&2)?3:1;
  const src=group[(offset+(level-firstLevel[tier])*step)%group.length];
  const flipX=!!(pick&256),flipY=level%2===0;
  const map=p=>(flipY?7-(p>>3):p>>3)*8+(flipX?7-p%8:p%8);
  return {start:map(src.start),goal:map(src.goal),forward:flipY?1:-1,pieces:src.pieces.map(([p,t])=>[map(p),t])};
}
export function difficulty(l){return labels[tierFor(l)];}

