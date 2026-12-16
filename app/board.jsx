import React from 'react';
import {coord,rides,destinations,FILES,NAMES} from '../game/rules.mjs';
import {OpenDoor,Icon} from './graphics';
const indices=Array.from({length:64},(_,i)=>i);
export function Board({layout,board,pos,used,selected,onSquare,onGoal,ready,exiting,isDemo,locked,hasMoves,motion,resetKey}){
  const hop=rides(board,pos,used);
  const dest=selected===null?[]:destinations(board,selected,layout.forward);
  const bug=selected??pos,carrier=Boolean(board[bug]);
  const side=layout.goal<8?'north':'south';
  const target=coord(layout.goal).toUpperCase();
  const style={'--target':(layout.goal%8+.5)*12.5+'%'};
  return <div className={'board-shell door-'+side+(ready?' door-ready':'')} style={style} aria-label="Chessboard">
    <div className="ranks" aria-hidden="true">{[8,7,6,5,4,3,2,1].map(x=><span key={x}>{x}</span>)}</div>
    <div className="board-grid" role="group" aria-label="Board squares">{indices.map(i=>{
      const type=board[i],canHop=selected===null&&hop.includes(i),canRide=dest.includes(i),pickable=canHop||canRide||selected===i;
      let cls='square '+(((i%8+(i>>3))%2)?'dark':'light')+(canHop?' can-hop':'')+(canRide?' dest':'')+(selected===i?' selected':'')+(i===layout.goal?' landing':'')+(used.has(i)?' spent':'');
      const anim=motion?.to===i,dx=anim?(motion.from%8-i%8)*100:0,dy=anim?((motion.from>>3)-(i>>3))*100:0;
      return <button key={i} type="button" disabled={locked||!pickable} className={cls} onClick={()=>onSquare(i)} aria-label={coord(i)+(type?' '+NAMES[type]:'')+(used.has(i)?' · already used':'')+(i===layout.goal?' · exit square':'')+(canHop?' · hop on':canRide?' · ride here':'')}>{i===layout.goal&&<span className="door-mat" aria-hidden="true"><span className="door-mark"/><span className="mat-label">{target}</span></span>}{canRide&&<span className="destination"/>}{canHop&&<span className="hop-ring"/>}{type&&<span key={anim?motion.key:type} className={'piece-layer'+(anim?' ride-in':'')} style={{'--dx':dx+'%','--dy':dy+'%'}}><img draggable="false" className="piece" src={'/art/'+FILES[type]+'.svg'} alt=""/></span>}</button>
    })}
    {isDemo&&!hasMoves&&selected===null&&<svg className="demo-arc" viewBox="0 0 80 80" aria-hidden="true"><path d="M15 74Q15 63 23 65" fill="none" stroke="#daff9a" strokeWidth=".6" strokeDasharray=".8 1.15" strokeLinecap="round"/></svg>}
    <div key={resetKey} className={'bug-locator'+(exiting?' escaping':'')} style={{left:(bug%8)*12.5+'%',top:(bug>>3)*12.5+'%','--fly':layout.forward===-1?'-100%':'100%'}}><div className={'bug-carriage'+(carrier?' aboard':'')}><img key={selected!==null?'hop-'+selected:'rest'} className={selected!==null?'bug hop':'bug'} src="/art/bug.svg" alt="Ladybug"/></div></div>
    <button type="button" disabled={!ready||locked} onClick={onGoal} className={'exit '+side} aria-label={'Enter the door from '+target} title={ready?'Click to enter the door':'Ride to '+target+' first'}><OpenDoor/></button>
    </div>
    <div className="files" aria-hidden="true">{[...'ABCDEFGH'].map(x=><span key={x}>{x}</span>)}</div>
  </div>
}
export function Guide(){
  return <section className="guide" aria-label="How to play"><h2><Icon name="book" size={17}/> How to play</h2>
    <div className="guide-items">
    <div className="guide-item"><span className="step-icon red"><img src="/art/bug.svg" alt=""/></span><div><h3>Hop on</h3><p>Click a piece one square away, even diagonally.</p></div></div>
    <div className="guide-item"><span className="step-icon gold"><img src="/art/knight.svg" alt=""/></span><div><h3>Catch a ride</h3><p>Click a highlighted square to ride the piece there. Each piece moves as it does in chess. <strong>Each piece can be used only once.</strong></p></div></div>
    <div className="guide-item"><span className="step-icon green"><OpenDoor/></span><div><h3>Enter the door</h3><p>Ride onto the marked square directly in front of the door. Then click the door to hop straight through.</p></div></div></div>
  </section>;
}

