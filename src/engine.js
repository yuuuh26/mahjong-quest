import M from '@kobalab/majiang-core'
const {Shoupai,Util,Shan}=M
const rules=M.rule({'赤牌':{m:0,p:0,s:0},'ダブル役満あり':false,'最大同時和了数':1,'途中流局あり':false,'流し満貫あり':false})
export const all=Array.from({length:34},(_,i)=>'mpsz'[Math.floor(i/9)]+(i%9+1))
export const dora=Shan.zhenbaopai
export const parse=s=>[...s.matchAll(/([mpsz])(\d+)/g)].flatMap(([,k,v])=>[...v].map(n=>k+n))
const omit=(a,i)=>a.filter((_,j)=>i!==j)
const count=(a,t)=>a.filter(x=>x===t).length
export function valid(a,n){
  return Array.isArray(a)&&a.length===n&&a.every(t=>all.includes(t)&&count(a,t)<=4)
}
export function deck(rng=Math.random){
  const a=all.flatMap(t=>Array(4).fill(t))
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
export function deal(rng){
  const w=deck(rng)
  const players=Array.from({length:4},()=>({hand:w.splice(0,13).sort(),river:[],reach:0,miss:false,score:25000}))
  const dead=w.splice(0,14)
  players[0].hand.push(w.pop())
  return {players,dead,w,turn:0,phase:'play',log:[],result:null}
}
export const distance=a=>Util.xiangting(new Shoupai(a))
export function waits(a){
  if(!valid(a,13)||distance(a)!==0)return []
  return Util.tingpai(new Shoupai(a))
}
export function score(hand,{seat=0,from=null,reach=0,first=false,last=false,ippatsu=false,indicator,ura,sticks=0}={}){
  if(!valid(hand,14)||from===seat)return null
  const tsumo=from===null, win=hand.at(-1)
  const a=new Shoupai(hand.slice(0,-1))
  if(tsumo)a.zimo(win)
  const value=Util.hule(a,tsumo?null:win+'?+=-'[(4+from-seat)%4],Util.hule_param({
    rule:rules,menfeng:seat,lizhi:reach,yifa:!!reach&&ippatsu,haidi:last?(tsumo?1:2):0,
    tianhu:tsumo&&first?(seat?2:1):0,baopai:indicator,fubaopai:reach?ura:null,lizhibang:sticks
  }))
  return value?.defen?value:null
}
// No hidden hands, dead wall contents or future draws enter the decision interface.
export function view(g,i){
  const p=g.players[i]
  return {hand:p.hand.slice(),seat:i,score:p.score,reach:p.reach,left:g.w.length,
    indicator:g.dead[0],rivers:g.players.map(q=>q.river.slice()),declarations:g.players.map(q=>q.reach)}
}
export function canReach(v,index){
  return !v.reach&&v.left>=4&&v.score>=1000&&v.hand.length===14&&Number.isInteger(index)
    &&index>=0&&index<14&&waits(omit(v.hand,index)).length>0
}
export function rank(v,fast=false){
  if(v.hand.length!==14)return []
  const seen=v.hand.concat(v.rivers.flat(),v.indicator)
  const threats=v.rivers.filter((_,i)=>i!==v.seat&&v.declarations[i])
  const options=[...new Set(v.reach?v.hand.slice(-1):v.hand)].map(t=>{
    const index=v.hand.lastIndexOf(t),rest=omit(v.hand,index)
    const sh=distance(rest)
    const useful=fast&&sh>0?[]:Util.tingpai(new Shoupai(rest))
    const remain=useful.reduce((n,x)=>n+4-count(seen,x),0)
    const safe=threats.filter(r=>r.includes(t)).length
    const near=rest.filter(x=>x===t||(x[0]===t[0]&&t[0]!=='z'&&Math.abs(x[1]-t[1])<=2)).length
    const priority= -sh*200+remain*2+(sh>=2?55:4)*safe-near-(dora(v.indicator)===t?5:0)
    return {t,index,rest,sh,useful,remain,safe,near,priority}
  })
  return options.sort((a,b)=>b.priority-a.priority)
}
export function cpu(v){
  if(v.reach)return {idx:13,riichi:false}
  const best=rank(v,true)[0]
  return {idx:best.index,riichi:best.sh===0&&best.remain>0&&canReach(v,best.index)}
}
export function furiten(p){
  return p.miss||waits(p.hand).some(t=>p.river.includes(t))
}
function params(g,i,from){
  const p=g.players[i]
  return {seat:i,from,reach:p.reach?(p.reach===1?2:1):0,first:!p.river.length,
    last:!g.w.length,ippatsu:p.reach===p.river.length,indicator:g.dead[0],ura:undefined,
    sticks:g.players.filter(x=>x.reach).length}
}
export function selfWin(g){
  if(g.phase!=='play')return null
  return score(g.players[g.turn].hand,params(g,g.turn,null))
}
function claim(g,i){
  const p=g.players[i],t=g.players[g.turn].river.at(-1)
  if(!waits(p.hand).includes(t)||furiten(p))return null
  return score([...p.hand,t],params(g,i,g.turn))
}
function finish(g,i,from,value){
  if(g.players[i].reach)value=score(g.players[i].hand.concat(from===null?[]:[g.players[from].river.at(-1)]),{...params(g,i,from),ura:g.dead[1]})
  g.players.forEach((p,k)=>p.score+=value.fenpei[k])
  g.result={winner:i,from,value,hand:g.players[i].hand.concat(from===null?[]:[g.players[from].river.at(-1)])}
  g.phase='over'
}
export function win(g){
  if(g.phase==='ask'){
    const value=claim(g,0)
    if(!value)throw Error('ロン不可')
    return finish(g,0,g.turn,value)
  }
  const value=selfWin(g)
  if(!value)throw Error('ツモ不可')
  finish(g,g.turn,null,value)
}
function next(g,start){
  const from=g.turn,p=g.players[from],t=p.river.at(-1)
  for(let k=start;k<4;k++){
    const i=(from+k)%4, q=g.players[i]
    if(!waits(q.hand).includes(t))continue
    const value=claim(g,i)
    if(value){
      if(i===0){g.phase='ask';return}
      return finish(g,i,from,value)
    }
    if(i===0)g.notice=furiten(q)?'フリテン中。ロンはできません。自分で引くツモを狙おう。':'形は完成。でも役がないのでロンできません。ドラだけでは役になりません。'
    q.miss=true
  }
  if(g.pending){
    p.reach=p.river.length;p.score-=1000
  }
  g.pending=false
  if(!g.w.length){
    const ready=g.players.map(q=>!!waits(q.hand).length),n=ready.filter(Boolean).length
    if(n&&n<4)g.players.forEach((q,i)=>q.score+=ready[i]?3000/n:-3000/(4-n))
    g.result={winner:null,ready};g.phase='over';return
  }
  g.turn=(from+1)%4
  const q=g.players[g.turn]
  if(!q.reach)q.miss=false
  q.hand.push(g.w.pop())
  g.phase='play'
}
export function pass(g){
  if(g.phase!=='ask')throw Error('見送り不可')
  g.players[0].miss=true
  g.notice='ロンを見送りました。'+(g.players[0].reach?'リーチ後はこの局、ツモだけでアガれます。':'次の自分のツモまではロンできません。')
  next(g,5-g.turn)
}
export function discard(g,idx,riichi=false){
  const p=g.players[g.turn]
  if(g.phase!=='play'||p.hand.length!==14||!Number.isInteger(idx)||idx<0||idx>13||
    (p.reach&&idx!==13)||(riichi&&!canReach(view(g,g.turn),idx)))throw Error('不正な打牌')
  if(g.turn===0)g.notice=''
  const [t]=p.hand.splice(idx,1)
  p.hand.sort();p.river.push(t)
  g.log.push([g.turn,idx,!!riichi])
  g.pending=!!riichi
  next(g,1)
}
export function step(g){
  if(g.phase!=='play'||g.turn===0)throw Error('CPUの番ではありません')
  if(selfWin(g))return win(g)
  const action=cpu(view(g,g.turn))
  discard(g,action.idx,action.riichi)
}
