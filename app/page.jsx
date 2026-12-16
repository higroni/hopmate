'use client';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Board,Guide} from './board';
import {Icon,OpenDoor} from './graphics';
import {Splash} from './splash';
import {chime,stopSounds} from './sound';
import {DEMO,levelFor,difficulty} from '../game/levels.mjs';
import {initial,ride,rides,destinations,coord,NAMES,DURATION,RULES_VERSION} from '../game/rules.mjs';

const blank=()=>({path:[],sel:null});
const number=n=>new Intl.NumberFormat('en-US').format(n);
const pad=n=>String(n).padStart(2,'0');
const clock=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return pad(Math.floor(s/60))+':'+pad(s%60)};
function saved(store,key){try{return store.getItem(key)}catch{return null}}
function save(store,key,value){try{if(value===null)store.removeItem(key);else store.setItem(key,value)}catch{}}
async function api(action,data){
  let resp;
  try {
    resp=await fetch('/api/'+action,{method:data?'POST':'GET',headers:data?{'Content-Type':'application/json'}:undefined,body:data?JSON.stringify({...data,rulesVersion:RULES_VERSION}):undefined,cache:'no-store',signal:AbortSignal.timeout(10000)});
  } catch {
    throw Error('Couldn’t reach the game server. Check your connection and try again.');
  }
  if(!resp.headers.get('content-type')?.includes('json'))throw Error('The server didn’t respond. Try again.');
  const result=await resp.json();if(!resp.ok)throw Object.assign(Error(result.error||'Couldn’t connect to the game server.'),{status:resp.status});return result;
}
function makeRun(server,old){
  return {...server,rulesVersion:RULES_VERSION,...(old?.rulesVersion===RULES_VERSION&&old.id===server.id&&old.level===server.level?{path:old.path||[],sel:old.sel??null}:blank()),deadline:Date.now()+server.ends-server.serverNow};
}
function Banner({children,type='info'}){return <div className={'notice '+type} role="status">{children}</div>}
function Rankings({onClose,me}){
  const dialog=useRef(null);const [rows,setRows]=useState(null),[err,setErr]=useState(''),[version,setVersion]=useState(0);
  useEffect(()=>{const el=dialog.current;el.showModal();return()=>el.close()},[]);
  useEffect(()=>{let live=true;async function load(){try{const data=await api('top');if(live){setRows(data.rows);setErr('')}}catch(e){if(live)setErr(e.message)}}load();const timer=setInterval(load,12000);return()=>{live=false;clearInterval(timer)}},[version]);
  return <dialog className="rank-dialog" ref={dialog} onCancel={onClose} aria-labelledby="rank-title" onClick={e=>{if(e.target===dialog.current){const b=dialog.current.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)onClose()}}}>
    <header><span className="dialog-trophy"><Icon name="trophy" size={30}/></span><button className="icon-btn close" onClick={onClose} aria-label="Close leaderboard"><Icon name="close"/></button></header>
    <div className="eyebrow">ALL-TIME LEADERBOARD</div><h2 id="rank-title">Top <em>20</em></h2><p>Each player’s best score from a completed round.</p>
    {err&&<Banner>{err} <button className="link-btn" onClick={()=>setVersion(v=>v+1)}>Try again</button></Banner>}
    <div className="rank-scroll"><table>
      <thead><tr><th scope="col">Rank</th><th scope="col">Player</th><th scope="col" className="rank-levels">Levels cleared</th><th scope="col">Score</th></tr></thead>
      <tbody>{rows?.map(row=><tr key={row.rank} className={row.name.toLowerCase()===me?.toLowerCase()?'mine':''}>
        <td>{pad(row.rank)}</td><td>{row.name}</td><td className="rank-levels">{number(row.levelsCleared)}</td><td>{number(row.score)}</td>
      </tr>)}</tbody></table>
    {!rows&&!err&&<p className="empty">Loading scores…</p>}{rows?.length===0&&<div className="empty"><Icon name="trophy" size={30}/><strong>First place is up for grabs.</strong><p>Finish a round to post the first score.</p></div>}</div>
  </dialog>
}
export default function Home(){
  const [run,setRun]=useState(null),[screen,setScreen]=useState('intro');
  const [name,setName]=useState(''),[sound,setSound]=useState(true),[rank,setRank]=useState(false);
  const [busy,setBusy]=useState(false),[err,setErr]=useState(''),[toast,setToast]=useState(''),[motion,setMotion]=useState(null),[now,setNow]=useState(Date.now);
  const [restore,setRestore]=useState(null),[boot,setBoot]=useState(true);
  const [exiting,setExiting]=useState(false);
  const lock=useRef(false),clockTick=useRef(null),nameInput=useRef(null),messageTimer=useRef(null),boardPanel=useRef(null);
  const playing=screen==='play',finished=screen==='end';
  const level=playing||finished?run?.level||1:1;
  const layout=useMemo(()=>playing||finished?levelFor(run.seed,level):DEMO,[playing,finished,run?.seed,level]);
  const state=run;
  const {board,pos,used}=useMemo(()=>{
    let v=initial(layout);
    for(const [from,to] of state?.path||[])v=ride(v,from,to,layout.forward);
    return v;
  },[layout,state?.path]);
  const sel=state?.sel??null,elapsed=playing?Math.max(0,run.deadline-now):finished?0:DURATION;
  const ownGoal=sel===null&&pos===layout.goal;
  const stuck=sel===null&&!ownGoal&&!rides(board,pos,used).some(i=>destinations(board,i,layout.forward).length);
  const blocked=sel!==null&&!destinations(board,sel,layout.forward).length;
  function notice(msg){setToast(msg);clearTimeout(messageTimer.current);messageTimer.current=setTimeout(()=>setToast(''),2300)}
  function afterState(s,old){const next=makeRun(s,old);setRun(next);setNow(Date.now());setScreen(s.finished?'end':'play');if(s.finished)save(sessionStorage,'skok-match',null);return next;}
  async function resume(old){
    if(lock.current)return;lock.current=true;setBusy(true);setErr('');
    try{const s=await api('state',{id:old.id});afterState(s,old);setRestore(null)}
    catch(e){if(e.status===404){save(sessionStorage,'skok-match',null);setRestore(null)}else setRestore(old);setErr(e.message)}
    finally{setBusy(false);setBoot(false);lock.current=false}
  }
  useEffect(()=>{
    const storedName=saved(localStorage,'skok-name');if(storedName)setName(storedName);setSound(saved(localStorage,'skok-sound')!=='off');
    let old;try{old=JSON.parse(saved(sessionStorage,'skok-match'))}catch{}
    if(old?.id)resume(old);else setBoot(false);
    return()=>clearTimeout(messageTimer.current);
  },[]);
  useEffect(()=>{if(playing&&run)save(sessionStorage,'skok-match',JSON.stringify({id:run.id,level:run.level,path:run.path,sel:run.sel,rulesVersion:RULES_VERSION}))},[playing,run]);
  useEffect(()=>{if(!playing)return;const t=setInterval(()=>setNow(Date.now()),100);return()=>clearInterval(t)},[playing]);
  useEffect(()=>{if(!playing)return;const sec=Math.ceil(elapsed/1000);if(sec>=1&&sec<=5&&clockTick.current!==sec){clockTick.current=sec;chime('tick',sound)}},[playing,elapsed,sound]);
  useEffect(()=>{if(!playing||elapsed>0||busy||lock.current)return;
    let alive=true;const t=setTimeout(()=>{if(alive)finishRound()},err?2500:20);
    return()=>{alive=false;clearTimeout(t)};
  },[playing,Math.ceil(elapsed/1000),busy,err]);
  async function finishRound(){
    if(lock.current||!run)return;
    lock.current=true;setBusy(true);
    try{const s=await api('state',{id:run.id});afterState(s,run);setErr('');if(s.finished){chime('end',sound);setToast('');setMotion(null)}}
    catch(e){setErr(e.message+' Reconnecting…')}
    finally{lock.current=false;setBusy(false)}
  }
  async function start(e){
    e?.preventDefault();if(lock.current||boot)return;
    const player=name.trim();if(!player){setErr('Enter a nickname to start your round.');nameInput.current?.focus();return;}
    chime('start',sound);lock.current=true;setBusy(true);setErr('');
    try{const s=await api('start',{name:player});afterState(s);setToast('');setMotion(null);clockTick.current=null;save(localStorage,'skok-name',s.name);if(window.matchMedia('(max-width: 760px)').matches)setTimeout(()=>boardPanel.current?.scrollIntoView({block:'nearest'}),30)}
    catch(e){setErr(e.message)}
    finally{lock.current=false;setBusy(false)}
  }
  function square(i){
    if(!playing||lock.current||Date.now()>=run.deadline)return;
    setErr('');setToast('');
    if(sel===null){
      if(!rides(board,pos,used).includes(i))return;
      setRun(s=>({...s,sel:i}));chime('hop',sound);
    }else if(sel===i){setRun(s=>({...s,sel:null}));}
    else if(destinations(board,sel,layout.forward).includes(i)){
      setMotion({from:sel,to:i,key:Date.now()});
      setRun(s=>({...s,path:[...s.path,[sel,i]],sel:null}));chime('ride',sound);
    }
  }
  function back(reset=false){
    if(!playing||busy||Date.now()>=run.deadline)return;
    setRun(s=>({...s,sel:null,path:reset?[]:s.sel!==null?s.path:s.path.slice(0,-1)}));setErr('');setToast('');setMotion(null);chime('undo',sound);
  }
  async function goal(){
    if(!playing||!ownGoal||lock.current)return;
    if(Date.now()>=run.deadline){finishRound();return;}
    lock.current=true;setBusy(true);setExiting(true);setErr('');
    try{
      const hopAnimation=new Promise(resolve=>setTimeout(resolve,350));
      const [s]=await Promise.all([api('level',{id:run.id,level,path:run.path}),hopAnimation]);
      afterState(s,run);setMotion(null);
      if(s.level>run.level){chime('win',sound);notice('Level '+pad(level)+' cleared!  +'+number(s.score-run.score)+' points')}
      else if(s.finished){chime('end',sound);setToast('')}
    }catch(e){setErr(e.message+' Click the door to submit your score again.')}
    finally{setExiting(false);lock.current=false;setBusy(false)}
  }
  function setSoundEnabled(on){
    setSound(on);save(localStorage,'skok-sound',on?'on':'off');
    if(!on)stopSounds();
  }
  function toggleSound(){
    setSoundEnabled(!sound);
    if(!sound)chime('hop',true);
  }
  function testSound(){
    setSoundEnabled(true);
    return chime('win',true);
  }
  const exitSquare=coord(layout.goal).toUpperCase();
  const besideExit=(pos>>3)===(layout.goal>>3)&&Math.abs(pos-layout.goal)===1;
  let instruction='Click a piece next to the ladybug.';
  if(ownGoal) instruction='Click the open door to exit.';
  else if(blocked) instruction='This piece is blocked. Click it again to hop off.';
  else if(sel!==null) instruction='Click a highlighted square to ride there.';
  else if(besideExit) instruction=stuck
    ? 'Undo a move and ride to '+exitSquare+' to enter the door.'
    : 'Ride to '+exitSquare+' directly in front of the door.';
  else if(stuck) instruction='Dead end. Undo your last move or restart the level.';
  const header=(
    <header className="topbar"><div className="brand"><span className="brand-bug"><img src="/art/bug.svg" alt=""/></span><span>HOP<span className="brand-accent">MATE</span></span></div>
      <nav aria-label="Game options"><button className={'nav-btn sound '+(!sound?'off':'')} onClick={toggleSound} aria-pressed={sound} aria-label={sound?'Mute sound':'Enable sound'}><Icon name={sound?'sound':'mute'} size={18}/><span>Sound {sound?'on':'off'}</span></button><button className="nav-btn top-btn" onClick={()=>setRank(true)}><Icon name="trophy" size={17}/> Top 20</button></nav>
    </header>
  );
  return <div className={'arcade '+(playing?'in-game':'')}><div className="forest-bg" aria-hidden="true"/>
    <audio id="game-audio" preload="auto" src="/sfx/start.wav" aria-hidden="true"/>
    {screen==='intro'?<Splash header={header} name={name} onName={setName} nameRef={nameInput} sound={sound}
      onPlay={restore?e=>{e.preventDefault();resume(restore)}:start} connecting={busy||boot} resuming={!!restore}
      error={err} onTest={testSound} covered={rank}/>:<div className="wrap">
    {header}
    <main><div className="game-layout">
    <section className="side">
      {playing&&<>
        <div className="eyebrow"><span className="pixel-dots"/> ROUND IN PROGRESS</div><h1 className="game-title">Level <em>{pad(level)}</em></h1><div className="difficulty">{difficulty(level)} <span>·</span> {layout.pieces.length} {layout.pieces.length===1?'piece':'pieces'}</div>
        <div className="scorebox"><span><Icon name="points" size={16}/> Total score</span><strong>{number(run.score)}</strong></div>
        <div className="mission"><span className="eyebrow">NEXT MOVE</span><h2>{ownGoal?'One last hop':blocked?'Blocked piece':sel!==null?'Choose a square':stuck?'Backtrack':'Choose a piece'}</h2><p>{instruction} {sel!==null?NAMES[board[sel]]+' on '+coord(sel)+'.':''}</p></div>
        <div className="game-actions"><button onClick={()=>back()} disabled={busy||(!state.path.length&&sel===null)}><Icon name="undo" size={16}/> Undo move</button><button onClick={()=>back(true)} disabled={busy||(!state.path.length&&sel===null)}><Icon name="retry" size={16}/> Restart level</button></div>
        <div className="round-note"><Icon name="user" size={15}/>{run.name}</div>
      </>}
      {finished&&<>
        <div className="eyebrow"><Icon name="time" size={16}/> TIME’S UP</div><h1 className="game-title">Round <em>over.</em></h1><p className="lead">{run.name}, you cleared {run.level-1} {run.level===2?'level':'levels'}.</p>
        <div className="scorebox final-score"><span><Icon name="trophy" size={17}/> Your score</span><strong>{number(run.score)}</strong><small>points</small></div><p className="result-rank">Score saved. {run.rank?'Your all-time rank is #'+number(run.rank)+'.':''}</p>
        <button className="primary" disabled={busy} onClick={()=>{setName(run.name);setScreen('intro');setRun(null);setMotion(null);setToast('');setErr('')}}><Icon name="retry"/> Play again</button><button className="result-top" onClick={()=>setRank(true)}><Icon name="trophy" size={17}/> Leaderboard</button>
      </>}
      {err&&<Banner type="error">{err}</Banner>}
    </section>
    <section ref={boardPanel} className="cabinet" aria-label="Game board">
      <div className="cab-head"><div className="cab-title"><span className="live-led"/>{finished?'Round over':'Live round'}</div><div className={'cab-clock'+(playing&&elapsed<15000?' urgent':'')}><Icon name="time" size={17}/>{clock(elapsed)}</div></div>
      <Board layout={layout} board={board} pos={pos} used={used} selected={sel} onSquare={square} onGoal={goal} ready={ownGoal&&!finished} exiting={exiting} locked={busy||finished||(playing&&elapsed<=0)} motion={motion} resetKey={level+'-'+screen}/>
      <div className={'board-msg'+(ownGoal?' ready':'')} role="status">{ownGoal&&!finished?<OpenDoor/>:<Icon name={finished?'trophy':sel!==null?'target':'cursor'} size={16}/>}<span>{finished?'Round complete':toast||instruction}</span></div>
      {playing&&<div className="time-track"><i style={{width:Math.max(0,Math.min(100,elapsed/DURATION*100))+'%'}}/></div>}
    </section></div>
    <Guide/>
    </main>
  </div>}{rank&&<Rankings onClose={()=>setRank(false)} me={run?.name||name}/>}</div>;
}

