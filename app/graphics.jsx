import React from 'react';
const paths={
 pause:<path d="M7 4h3v16H7zm7 0h3v16h-3z" fill="currentColor" stroke="none"/>,
 sound:<><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></>,
 mute:<><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6m0-6-6 6"/></>,
 trophy:<><path d="M7 3h10v5c0 4-2 6-5 6s-5-2-5-6zM7 5H3v3c0 2 2 4 5 4m9-7h4v3c0 2-2 4-5 4m-4 2v4m-4 3h8m-7-3h6"/></>,
 time:<><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/></>,
 play:<path d="M7 3.8 20 12 7 20.2z" fill="currentColor" stroke="none"/>,
 step:<><path d="m3 17 5-5 4 3 7-10m-5 0h5v5"/></>,
 retry:<><path d="M4 10a8 8 0 1 1 2 8M4 4v6h6"/></>,
 undo:<><path d="M4 10h10a6 6 0 0 1 0 12M4 10l5-5m-5 5 5 5" transform="translate(0 -2)"/></>,
 close:<path d="m6 6 12 12m0-12L6 18"/>,user:<><circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.9 2-6.2 7-6.2s7 2.3 7 6.2"/></>,
 target:<><path d="M9 3H4v5m11-5h5v5M4 16v5h5m11-5v5h-5"/><circle cx="12" cy="12" r="3"/></>,
 help:<><circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2c-1.2 1-2 1-2 3m0 2v.2"/></>,
 cursor:<path d="m5 3 14 11-7 .5-3 6.5z"/>, points:<path d="m12 2 2.9 6 6.5 1-4.7 4.6 1.1 6.5-5.8-3-5.8 3 1.1-6.5L2.6 9l6.5-1z"/>,
 layers:<><path d="m3 8 9-5 9 5-9 5zm0 5 9 5 9-5m-18 5 9 5 9-5"/></>,
 check:<path d="m3 12 6 6L21 5"/>,book:<><path d="M3 4h6l3 2 3-2h6v14h-6l-3 2-3-2H3zm9 2v14"/></>
};
export function Icon({name,size=20,...props}){return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>}
const pixels={H:['11011','11011','11011','11111','11011','11011','11011'],P:['11110','11011','11011','11110','11000','11000','11000'],E:['11111','11000','11000','11110','11000','11000','11111'],O:['01110','11011','11011','11011','11011','11011','01110'],M:['1100011','1110111','1111111','1101011','1100011','1100011','1100011'],A:['01110','11011','11011','11111','11011','11011','11011'],T:['11111','11111','00100','00100','00100','00100','00100'],'.':['00','00','00','00','00','11','11']};
export function Word({word}){
  let x=0;const output=[];
  for(const [i,char] of [...word].entries()){const matrix=pixels[char];for(let y=0;y<matrix.length;y++)for(let z=0;z<matrix[y].length;z++)if(matrix[y][z]==='1')output.push(<rect key={i+'-'+z+'-'+y} x={x+z} y={y} width="1.015" height="1.015"/>);x+=matrix[0].length+1;}
  return <svg viewBox={'0 0 '+(x-1)+' 7'} aria-hidden="true" fill="currentColor" shapeRendering="crispEdges">{output}</svg>
}
export function OpenDoor(){
  return <svg viewBox="0 0 42 38" aria-hidden="true" shapeRendering="crispEdges">
    <path fill="#13241b" d="M5 34V7h3V4h3V2h23v2h3v3h2v27h2v3H2v-3z"/>
    <path fill="#b38348" d="M7 34V8h3V6h3V4h19v2h3v2h2v26h-5V10H13v24z"/>
    <path fill="#e5c27a" d="M9 10V8h3V6h20v2h2v2zm-1 1h3v21H8zm25 0h2v21h-2z"/>
    <path fill="#142a25" d="M13 10h19v24H13z"/>
    <path fill="var(--door-light,#cddc84)" d="M16 12h15v20H16z"/>
    <path fill="#f3edc3" d="M23 13h7v17h-9v-6h2z"/>
    <path fill="#25351f" d="M11 8l11 6v20l-11-3z"/>
    <path fill="#9e6137" d="m12 10 8 5v16l-8-2z"/>
    <path fill="#d29750" d="m13 12 2 1v15l-2-1zm5 3 2 1v13l-2-1z"/>
    <path fill="#f4d781" d="M17 22h3v3h-3z"/>
    <path fill="#765e40" d="M4 33h34v3H4z"/><path fill="#e4cb86" d="M7 32h28v2H7z"/>
  </svg>;
}
