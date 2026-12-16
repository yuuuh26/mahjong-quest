const red='#be302a',black='#172d38',green='#007454'
const suit={m:'萬',p:'筒',s:'索'},hon=' 東南西北白發中'
export const label=t=>t[0]==='z'?hon[t[1]]:t[1]+suit[t[0]]
export const say=t=>t[0]==='z'?['','トン','ナン','シャー','ペイ','ハク','ハツ','チュン'][t[1]]:
  ['','イー','リャン','サン','スー','ウー','ロー','チー','パー','キュー'][t[1]]+({m:'マン',p:'ピン',s:'ソウ'})[t[0]]
const coords=[[],[[30,40]],[[30,21],[30,59]],[[15,17],[30,40],[45,63]],[[16,20],[44,20],[16,60],[44,60]],[[15,15],[45,15],[30,40],[15,65],[45,65]]]
for(let n=6;n<=9;n++)coords[n]=n===6?[14,40,66].flatMap(y=>[[16,y],[44,y]]):n===7?[[11,10],[30,18],[49,26],[17,45],[43,45],[17,67],[43,67]]:n===8?[11,30,50,69].flatMap(y=>[[16,y],[44,y]]):[15,40,65].flatMap(y=>[[11,y],[30,y],[49,y]])
function face(t){
  const s=t[0],n=+t[1]
  const char=(x,y,size,c,color)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="900" fill="${color}" font-family="Noto Serif CJK JP,Yu Mincho,serif">${c}</text>`
  if(s==='z')return n===5?'<rect x="10" y="10" width="40" height="60" rx="3" fill="none" stroke="#315c87" stroke-width="4"/>':char(30,58,54,hon[n],n===7?red:n===6?green:black)
  if(s==='m')return char(30,34,39,' 一二三四五六七八九'[n],black)+char(30,73,41,'萬',red)
  if(s==='s'&&n===1)return '<path fill="#057451" d="M11 74Q18 62 21 46C3 23 39 33 30 19C23 4 46 2 46 14L57 17L44 20Q39 22 44 32Q57 54 30 56L19 75L24 55Z"/><path d="M6 59Q10 29 36 33Q31 48 6 59" fill="#214479" stroke="#fff" stroke-width="2"/><circle cx="38" cy="13" r="3" fill="#fff"/><path fill="#c52b20" d="M33 7L25 2L44 3L44 9Z M32 55L33 65L46 69L29 69Z"/>'
  return coords[n].map(([x,y],i)=>{
    const color=s==='s'?((n===5&&i===2||n===7&&i<3||n===9&&i>=3&&i<6)?red:green):
     (n===1?green:n===2?i?black:green:n===3?[black,red,green][i]:n===4?(i===0||i===3?black:green):n===5?i===2?red:black:n===6?i<2?green:red:n===7?i<3?green:red:n===8?black:[green,red,black][Math.floor(i/3)])
    const r=[0,24,14,11,12,10,11,9,8,8][n]
    return s==='p'?`<g transform="translate(${x} ${y}) scale(${r/10})"><circle r="10" fill="${color}"/><circle r="6" fill="none" stroke="#fff9eb" stroke-width="1.8"/><circle r="2.3" fill="#fff9eb"/>${n===1?'<circle r="8" stroke="#fff9eb" fill="none" stroke-dasharray="1 2"/><circle r="5" fill="#c83227"/>':''}</g>`:
    `<g transform="translate(${x} ${y}) scale(${n<5?1.23:n>6?.82:1})" fill="${color}"><rect x="-5" y="-11" width="10" height="22" rx="3"/><path d="M-7 -11h14v4H-7zM-7 7h14v4H-7zM-7 -2h14v4H-7z"/><path stroke="#fff" d="M-2 -7v5m0 4v5"/></g>`
  }).join('')
}
const tiles={}
export const tile=t=>tiles[t]??=`<span class="tile" title="${label(t)}（${say(t)}）" role="img" aria-label="${label(t)}"><svg viewBox="0 0 60 80">${face(t)}</svg></span>`
export const row=hand=>hand.map(tile).join('')
const paths={
 home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
 book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
 graph:'M4 19V12H7V19ZM11 19V5H14V19ZM18 19V9H21V19Z',
 settings:'M3 7H8M12 7H21M3 17H13M17 17H21M8 7a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M13 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
 arrow:'M9 5L16 12 9 19',back:'M15 5L8 12 15 19',close:'M5 5L19 19M5 19L19 5',
 play:'M7 4L20 12 7 20Z', bulb:'M9 21H15M9 17C9 14 5 13 5 9A7 7 0 1 1 19 9C19 13 15 14 15 17ZM12 17V11M10 9L12 11 14 9',
 check:'M4 12L9 17 20 6',leaf:'M20 3Q19 6 10 6C0 6 1 20 10 20Q22 20 20 3ZM3 22L15 10',
 table:'M3 5H21V19H3ZM3 12H21M9 5V12M15 12V19',star:'M12 2L15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z'
}
export const icon=k=>`<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`
export const fox='<img class="fox" src="./sensei.svg" alt="キツネの先生">'
