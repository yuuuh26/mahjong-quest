import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from '../src/engine.js'
import {seeded,validate,fresh,resume,restore} from '../src/state.js'
import {puzzle,yaku,lessons} from '../src/lessons.js'
const a=E.parse, hand=a('m123789p345s67z22'),no=a(lessons[9][2])
test('136 tiles, 34 types, four each',()=>{const d=E.deck();assert.equal(d.length,136);assert.equal(new Set(d).size,34);assert(E.valid(d,136))})
test('dead wall and first draw',()=>{const g=seeded(2);assert.equal(g.dead.length,14);assert.equal(g.w.length,69);assert.deepEqual(g.players.map(p=>p.hand.length),[14,13,13,13])})
test('discard, turn, draw and resume',()=>{let g=seeded(3),t=g.w.at(-1);E.discard(g,0);assert.equal(g.turn,1);assert.equal(g.players[1].hand.at(-1),t);assert.deepEqual(resume({log:g.log,seed:3,passed:false}),g)})
test('reject illegal actions',()=>{const g=seeded(1);for(const i of [-1,14,1.5])assert.throws(()=>E.discard(g,i));for(const f of [E.step,E.pass,E.win])assert.throws(()=>f(g))})
test('both waits',()=>assert.deepEqual(E.waits(hand),['s5','s8']))
test('furiten affects all waits',()=>assert(E.furiten({hand,river:['s8']})))
test('invalid shape / fifth tile',()=>{assert(!E.score([...hand,'z3']));assert(!E.score(a('m11111234567899')))})
test('no yaku',()=>assert.equal(E.score(no,{from:3}),null))
test('dora only',()=>assert.equal(E.score(no,{from:3,indicator:'s4'}),null))
test('riichi allows ron',()=>assert(E.score(no,{from:3,reach:1}).defen>0))
test('seven pairs',()=>assert(E.score(a('m1122p3344s5566z77')).hupai.some(h=>h.name==='七対子')))
test('kokushi',()=>assert(E.score(a('m19p19s19z12345671')).damanguan))
test('riichi conditions',()=>{let v={hand:[...hand,'z4'],score:1000,left:4};assert(E.canReach(v,13));for(const x of [{reach:1},{left:3},{score:999}])assert(!E.canReach({...v,...x},13))})
test('locked hand',()=>{let g=seeded(4);g.players[0].reach=1;assert.throws(()=>E.discard(g,0))})
test('dora wrap',()=>assert.deepEqual(['m9','z4','z7'].map(E.dora),['m1','z1','z5']))
test('no hidden information',()=>{const g=seeded(1),v=E.view(g,0);g.players[1].hand=[];g.w.reverse();g.dead[1]='p1';assert.deepEqual(v,E.view(g,0))})
for(let i=0;i<4;i++)test(yaku[i][0],()=>{const p=puzzle(i);assert(E.score([...p.hand,p.win],{reach:i===0?1:0}).hupai.some(x=>yaku[i][7].test(x.name)))})
test('32 reproducible rounds conserve tiles and funds',()=>{
 for(let n=0;n<32;n++){
  const g=seeded(n)
  while(g.phase!=='over'){
   assert(g.log.length<=70)
   if(g.phase==='ask'||E.selfWin(g))E.win(g)
   else if(g.turn)E.step(g)
   else E.discard(g,13)
   assert(E.valid([...g.dead,...g.w,...g.players.flatMap(p=>p.hand.concat(p.river))],136))
  }
  assert.equal(g.players.reduce((s,p)=>s+p.score,0)+(g.result.ready?1000*g.players.filter(p=>p.reach).length:0),100000)
 }
})
test('schema and restore protection',()=>{
 const d=fresh();assert.deepEqual(validate(JSON.stringify(d)),d)
 for(const patch of [{v:2},{done:[13]},{done:[1,1]},{match:{seed:1,log:[[2,12,false]],passed:false}}])assert.throws(()=>validate(JSON.stringify({...d,...patch})))
 const store={getItem:()=>null,setItem(){this.changed=true}}
 assert.throws(()=>restore(store,'{}'));assert(!store.changed)
})
