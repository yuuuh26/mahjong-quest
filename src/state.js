import {deal,discard,pass} from './engine.js'
export const key='mahjong-quest.save'
export function fresh(){
  return {v:1,done:[],studied:[],practice:[],hits:[0,0,0,0],games:0,wins:0,hints:0,history:[],
    sound:true,motion:true,vibrate:false,guide:1,match:null}
}
export function seeded(seed){
  // Deterministic shuffle for saved games. No moves can change this sequence.
  return deal(()=>{
    seed=(seed+0x6D2B79F5)|0
    let v=Math.imul(seed^seed>>>15,1|seed)
    v^=v+Math.imul(v^v>>>7,61|v)
    return ((v^v>>>14)>>>0)/4294967296
  })
}
export function resume(m){
  if(!m)return null
  const g=seeded(m.seed)
  for(const [seat,i,r] of m.log){
    if(g.phase==='ask')pass(g)
    if(g.turn!==seat||typeof r!=='boolean')throw Error()
    discard(g,i,r)
  }
  if(g.phase==='ask'&&m.passed)pass(g)
  if(g.phase==='over'||!!m.passed!==(g.players[0].miss&&g.phase!=='ask'&&!!m.passed))throw Error()
  return g
}
const num=n=>Number.isSafeInteger(n)&&n>=0&&n<=4294967295
export function validate(input){
  const o=JSON.parse(input),d=fresh()
  if(o.v!==1||Object.keys(o).length!==Object.keys(d).length||!Object.keys(d).every(k=>Object.hasOwn(o,k)))throw Error()
  if(!['sound','vibrate','motion'].every(k=>typeof o[k]==='boolean')||![0,1,2,3].includes(o.guide)||
   ![o.games,o.wins,o.hints].every(num)||o.wins>o.games||!Array.isArray(o.hits)||o.hits.length!==4||!o.hits.every(n=>num(n)&&n<=o.wins))throw Error()
  for(const k of ['done','studied','practice']){
    const a=o[k]
    if(!Array.isArray(a)||new Set(a).size!==a.length||!a.every(n=>num(n)&&n<(k==='done'?12:4)))throw Error()
  }
  if(!Array.isArray(o.history)||o.history.length>20||!o.history.every(h=>Array.isArray(h)&&h.length===3&&
    [null,0,1,2,3].includes(h[0])&&num(h[1])&&num(h[2])))throw Error()
  const m=o.match
  if(m!==null){
    if(!m||!num(m.seed)||typeof m.passed!=='boolean'||Object.keys(m).length!==3||!Array.isArray(m.log)||m.log.length>70||
      !m.log.every(a=>Array.isArray(a)&&a.length===3))throw Error()
    resume(m)
  }
  return o
}
export function restore(storage,input){
  const d=validate(input),old=storage.getItem(key)
  if(old)storage.setItem(key+'.previous',old)
  storage.setItem(key,JSON.stringify(d))
  return d
}
