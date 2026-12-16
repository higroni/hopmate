'use client';
import React,{useEffect,useRef,useState} from 'react';
import {Board,Guide} from './board';
import {Icon,Word} from './graphics';
import {audioReady,chime} from './sound';
import {DEMO} from '../game/levels.mjs';
import {initial,ride} from '../game/rules.mjs';

const start=initial(DEMO);
const rookRide=ride(start,50,26,DEMO.forward);
const knightRide=ride(rookRide,17,2,DEMO.forward);
const steps=[
  {state:start,caption:'The ladybug starts on b1, next to the rook.'},
  {state:start,selected:50,caption:'Hop onto the rook on c2. The dots show its legal moves.',cue:'hop'},
  {state:rookRide,from:50,to:26,caption:'Ride to c5. The rook turns gray after its one ride.',cue:'ride'},
  {state:rookRide,selected:17,caption:'Hop onto the knight on b6. It can reach the door square.',cue:'hop'},
  {state:knightRide,from:17,to:2,caption:'Ride the knight to c8, directly in front of the door.',cue:'ride'},
  {state:knightRide,exiting:true,caption:'Click the door. The ladybug hops straight through to the next level.',cue:'win'}
];

function AnimatedExample({sound,covered}){
  const [turn,setTurn]=useState(0);
  const [paused,setPaused]=useState(false);
  const [hidden,setHidden]=useState(false);
  const frame=turn%steps.length;
  const step=steps[frame];
  const soundRef=useRef(sound);
  soundRef.current=sound;
  useEffect(()=>{
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion=()=>setPaused(motion.matches);
    const onVisibility=()=>setHidden(document.hidden);
    onMotion();onVisibility();
    motion.addEventListener('change',onMotion);document.addEventListener('visibilitychange',onVisibility);
    return()=>{motion.removeEventListener('change',onMotion);document.removeEventListener('visibilitychange',onVisibility)};
  },[]);
  useEffect(()=>{
    if(paused||covered||hidden)return;
    const timer=setTimeout(()=>setTurn(t=>t+1),frame===5?2300:2800);
    return()=>clearTimeout(timer);
  },[turn,paused,covered,hidden,frame]);
  useEffect(()=>{
    if(step.cue&&audioReady())chime(step.cue,soundRef.current);
  },[turn,step]);
  return <section className="cabinet example" aria-label="Animated example">
    <div className="cab-head"><div className="cab-title"><span className="live-led"/> Demo board</div>
      <button type="button" className="demo-control" onClick={()=>setPaused(v=>!v)} aria-label={paused?'Resume demo':'Pause demo'}><Icon name={paused?'play':'pause'} size={15}/>{paused?'Resume':'Pause'}</button>
    </div>
    <Board layout={DEMO} {...step.state} selected={step.selected??null} ready={step.state.pos===DEMO.goal}
      exiting={!!step.exiting} isDemo={frame===0} locked hasMoves={frame>0} motion={step.from!=null?{from:step.from,to:step.to,key:turn}:null}
      resetKey={Math.floor(turn/steps.length)}/>
    <div className="demo-caption"><div className="demo-progress" aria-label={'Step '+(frame+1)+' of '+steps.length}>
      {steps.map((_,i)=><i key={i} className={i<=frame?'lit':''}/>)}
    </div><div className="caption-line"><p aria-live={paused?'polite':'off'}>{step.caption}</p>
      {paused&&<button type="button" className="demo-control" onClick={()=>setTurn(t=>t+1)}>Next step</button>}</div></div>
  </section>
}

export function Splash({header,name,onName,nameRef,onPlay,connecting,resuming,error,sound,onTest,covered}){
  const dialog=useRef(null),title=useRef(null);
  const [audioStatus,setAudioStatus]=useState('');
  const feedbackTimer=useRef(null);
  useEffect(()=>{
    const panel=dialog.current;
    panel.showModal();
    title.current.focus({preventScroll:true});
    return()=>{panel.close();clearTimeout(feedbackTimer.current)};
  },[]);
  async function test(){
    clearTimeout(feedbackTimer.current);
    const ok=await onTest();
    if(!dialog.current)return;
    setAudioStatus(ok?'Test sound played.':'Audio could not play. Check your tab’s sound setting and try again.');
    feedbackTimer.current=setTimeout(()=>setAudioStatus(''),ok?2200:6500);
  }
  return <dialog className="splash" ref={dialog} aria-labelledby="splash-title" onCancel={e=>e.preventDefault()}>
    {header}
    <div className="splash-content">
      <section className="splash-info">
        <div className="eyebrow"><span className="pixel-dots"/> Chess arcade</div>
        <h1 className="wordmark" id="splash-title" tabIndex={-1} ref={title} aria-label="Hopmate"><span><Word word="HOP"/></span><span><Word word="MATE."/></span></h1>
        <p className="lead">One ladybug. Three minutes. How many boards can you cross?</p>
        <Guide/>
        <form className="start-form" onSubmit={onPlay} noValidate>
          <label htmlFor="pilot">Player name</label>
          <div className="input-wrap"><Icon name="user" size={18}/><input ref={nameRef} id="pilot" value={name} onChange={e=>onName(e.target.value)} placeholder="Your nickname" autoComplete="nickname" maxLength={18} required/></div>
          <button type="submit" className="primary" disabled={connecting}><Icon name="play"/>{connecting?'Connecting…':resuming?'Resume round':'Play'}</button>
        </form>
        {error&&<div className="notice error" role="alert">{error}</div>}
        <div className="splash-audio"><button className="sound-test" type="button" onClick={test}><Icon name="sound" size={16}/> Test sound</button><span role="status">{audioStatus}</span></div>
      </section>
      <AnimatedExample sound={sound} covered={covered}/>
    </div>
  </dialog>
}
