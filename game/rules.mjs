export const RULES_VERSION = 2;
export const DURATION = 180000;
export const NAMES = {R:'Rook',Q:'Queen',B:'Bishop',N:'Knight',K:'King',P:'Pawn'};
export const FILES = {R:'rook',Q:'queen',B:'bishop',N:'knight',K:'king',P:'pawn'};
export const ROOK = [[1,0],[-1,0],[0,1],[0,-1]];
const DIAGONAL = [[1,1],[1,-1],[-1,-1],[-1,1]];
const ALL = [...ROOK,...DIAGONAL];
const KNIGHT = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
export function coord(pos){return 'abcdefgh'[pos%8]+(8-Math.floor(pos/8));}
export function adjacent(a,b){
  return Math.max(Math.abs(a%8-b%8),Math.abs((a>>3)-(b>>3)))===1;
}
export function destinations(board,from,forward=-1){
  const type=board[from];
  if(!type)return [];
  const x=from%8,y=from>>3;
  const dirs=type==='N'?KNIGHT:type==='B'?DIAGONAL:type==='R'?ROOK:type==='P'?[[0,forward]]:ALL;
  const limit=type==='N'||type==='K'?1:type==='P'?((forward===-1&&y===6)||(forward===1&&y===1)?2:1):7;
  const list=[];
  for(const [dx,dy] of dirs){
    for(let k=1;k<=limit;k++){
      const col=x+dx*k,row=y+dy*k,at=row*8+col;
      if(col<0||col>7||row<0||row>7||board[at])break;
      list.push(at);
    }
  }
  return list;
}
export function rides(board,pos,used){
  const list=[];
  for(let at=0;at<64;at++)if(board[at]&&adjacent(at,pos)&&!used.has(at))list.push(at);
  return list;
}
export function moved(board,from,to,forward=-1){
  const next=board.slice();next[to]=next[from];next[from]='';
  if(next[to]==='P'&&(to>>3)===(forward===-1?0:7))next[to]='Q';
  return next;
}
export function initial(layout){
  const board=Array(64).fill('');
  for(const [at,type] of layout.pieces)board[at]=type;
  return {board,pos:layout.start,used:new Set()};
}
// A ridden piece stays on its landing square for the rest of the level.
export function ride(state,from,to,forward){
  const used=new Set(state.used);
  used.add(to);
  return {board:moved(state.board,from,to,forward),pos:to,used};
}
export function verify(layout,path){
  if(!Array.isArray(path)||path.length<1||path.length>layout.pieces.length)return false;
  let state=initial(layout);
  for(const pair of path){
    if(!Array.isArray(pair)||pair.length!==2)return false;
    const [a,b]=pair;
    if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=64||b>=64||state.used.has(a)||!adjacent(state.pos,a)||!destinations(state.board,a,layout.forward).includes(b))return false;
    state=ride(state,a,b,layout.forward);
  }
  return state.pos===layout.goal;
}
export function points(level,elapsed){
  return 150+Math.min(15,level)*35+Math.round(750*Math.exp(-Math.max(0,elapsed)/30000));
}

