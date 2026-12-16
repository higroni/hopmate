let player;
let activated=false;

export function audioReady(){return activated;}

export function stopSounds(){
  player?.pause();
}

export async function chime(name,on){
  if(!on||typeof window==='undefined')return false;
  try{
    if(!player){
      player=document.getElementById('game-audio');
      if(!player)return false;
    }
    const source='/sfx/'+name+'.wav';
    if(player.getAttribute('src')!==source)player.setAttribute('src',source);
    else player.currentTime=0;
    // Keep the same media element. A Play or Test sound click authorizes it
    // directly, and later game events can reuse it without a context-resume race.
    await player.play();
    activated=true;
    return true;
  }catch(error){
    return error?.name==='AbortError';
  }
}
