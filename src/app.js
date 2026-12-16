import {tile,row,label,say,icon,fox} from './art.js'
import {parse,view,canReach,discard,step,win,pass,waits,furiten,rank,selfWin,dora,score} from './engine.js'
import {key,fresh,validate,restore,resume,seeded} from './state.js'
import {lessons,yaku,puzzle} from './lessons.js'
const app=document.querySelector('#app'), alertBox=document.querySelector('#alert')
let timer,notification,audio,locked=false,db=fresh(),g=null
function toast(s){alertBox.textContent=s;clearTimeout(notification);notification=setTimeout(()=>alertBox.textContent='',3700)}
try{
  const raw=localStorage.getItem(key)
  if(raw){db=validate(raw);g=resume(db.match)}
}catch{locked=true}
function save(){
  if(locked)return
  try{
    db.match=g&&g.phase!=='over'?{seed:db.match.seed,log:g.log,passed}:null
    localStorage.setItem(key,JSON.stringify(db))
  }catch{locked=true;toast('保存できません。設定から記録を書き出せます。')}
}
function sound(success=false){
  if(db.vibrate)navigator.vibrate?.(success?[18,40,18]:10)
  if(!db.sound||!window.AudioContext)return
  try{
    audio??=new AudioContext()
    if(audio.state==='suspended')audio.resume()
    ;(success?[523,659,784,1046]:[430]).forEach((freq,i)=>{
      const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+i*.085
      osc.frequency.value=freq;gain.gain.setValueAtTime(.052,t);gain.gain.exponentialRampToValueAtTime(.0001,t+(success?.45:.07))
      osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+.5)
    })
  }catch{}
}
let page='home',selected=-1,lesson=0,cleared=false,message='',detail=false,declare=false,
  stage=0,progress=0,reveal=false,passed=db.match?.passed||false,cacheReady=false,installEvent
const people=['あなた','ハル','リン','ソラ'],winds='東南西北'
const add=(a,i)=>{if(!a.includes(i))a.push(i)}
const btn=(id,body,cls='',attr='')=>`<button data-a="${id}" class="${cls}" ${attr}>${body}</button>`
const primary=(id,title)=>btn(id,title+icon('arrow'),'gold wide')
const header=(name,back='home')=>`<header>${btn(back,icon('back'),'circle','aria-label="戻る"')}<b>${name}</b>${btn('rules','？','circle','aria-label="練習ルール"')}</header>`
const nav=()=>`<nav>${[['home','ホーム','home'],['book','役図鑑','book'],['stats','記録','graph'],['settings','設定','settings']].map(([id,n,k])=>btn(id,icon(k)+n,page===id?'active':'')).join('')}</nav>`
const chip=s=>`<small class="chip">${s}</small>`
const meter=(n,max)=>`<div class="meter"><i style="width:${100*n/max}%"></i></div>`
const section=(name,desc,act,k)=>btn(act,`<span class="emblem">${icon(k)}</span><span><b>${name}</b><small>${desc}</small></span>${icon('arrow')}`,'line')
const strip=(a,cls='')=>`<div class="strip ${cls}">${row(a)}</div>`
const xp=()=>db.done.length*10+db.practice.length*20+db.games*10+db.wins*30
const lv=()=>Math.floor(xp()/100)+1
const title=()=>['入門者','麻雀見習い','役の探求者','初級雀士'][Math.min(lv()-1,3)]
const coach=s=>`<div class="talk">${fox}<div><strong>コハク先生</strong><div>${s}</div></div></div>`
const restrictions='東1局・あなたが親。ポン・チー・カンなしの練習卓です。'
function home(){
  const n=db.done.length,playing=db.match
  return `<div class="hero">
    <div class="top"><span class="brand"><i>◉</i> MAHJONG QUEST</span>${btn('settings',icon('settings'),'circle','aria-label="設定を開く"')}</div>
    <div class="logo">麻雀<span>クエスト</span></div>
    <p>一局ずつ、強くなろう。</p>
    <div class="trio">${row(['s1','z7','p1'])}</div>${fox}
    </div>
    <div class="wrap hall">
    <div class="level"><span class="rank">${icon('star')} Lv. ${lv()}</span><b>${title()}</b><small>${xp()%100} / 100 XP</small>${meter(xp()%100,100)}</div>
    ${locked?'<p class="warn">保存領域か記録を確認できないため、一時プレイ中です。既存記録の上書きを止めています。</p>':''}
    <div class="focus">
    <div class="between">${chip(playing?'中断中の対局':n===12?'入門クリア':'最初のクエスト')}<small>${playing?'東1局':n+' / 12 ステップ'}</small></div>
    <h1>${playing?'対局のつづき':n===12?'先生付き対戦':'はじめての麻雀'}</h1>
    <p>${playing?'前回の手牌から再開できます。':n===12?'今度はランダム配牌で挑戦しよう。':lessons[n][0]+'。先生と一緒に練習しよう。'}</p>
    ${primary(playing||n===12?'game':'learn',playing?'対局を再開':n===12?'練習卓へ':n?'つづきから':'入門をはじめる')}
    </div>
    ${n===12&&!playing?section('はじめての麻雀','12ステップをおさらい','learn','leaf'):section('先生付き対戦','CPU 3人と1局 ・ 鳴きなし', 'game','table')}
    ${section('基本の役を練習','固定の手牌でアガって覚える','book','book')}
    ${playing?section('はじめての麻雀','入門レッスンに戻る','learn','leaf'):''}
    <div class="foot">v${VERSION}　·　${cacheReady?'オフライン準備完了':'オフライン準備を確認中'}</div></div>${nav()}`
}
function tutor(){
  const [name,tip,base,options,answer,after]=lessons[lesson],hand=parse(base),choices=parse(options)
  const pick=(t,i)=>btn('pick:'+i,tile(t)+(lesson===5?'':`<small>${label(t)}</small>`),selected===i?'selected':'',`aria-label="${label(t)}"`)
  return header('はじめての麻雀')+`<div class="wrap">
    <div class="between">${chip('固定練習')}<small>STEP　${lesson+1} / 12</small></div>${meter(lesson+1,12)}
    <h1>${name}</h1>${coach(cleared?after:tip)}
    <div class="dojo ${cleared?'won':''}">
    ${lesson!==5?strip(hand,hand.length>8?'split':'big'):''}
    ${cleared?`<h2>${icon('check')} ${lesson===11?'入門クリア！':'できた！'}</h2>`:
    lesson===5?`<div class="split pick">${hand.map(pick).join('')}</div>`:
    choices.length?`<div class="pick">${choices.map(pick).join('')}</div>`:
    `<div class="actions">${(lesson===10?['ポン','チー','カン']:lesson===11?[answer]:lesson===9?['ロン','見送り']:['ツモ','リーチ']).map(s=>btn('answer:'+s,s,'light')).join('')}</div>`}
    </div>
    <p class="feedback" aria-live="polite">${message||(cleared?'':choices.length?'下の牌をタップしよう。':lesson===5?'捨てる牌を選んで、もう一度タップ。':'行動を選ぼう。')}</p>
    ${cleared?primary(lesson===11?'game':'next',lesson===11?'先生付き対戦へ':'次のステップ'):''}
    <div class="actions">${lesson?btn('prev','前に戻る'):''}${btn('list','ステップ一覧')}</div></div>`
}
function book(){
  return header('役図鑑')+`<div class="wrap"><h1>基本の4役</h1><p>役はアガるための条件。「翻（ハン）」は得点のもとになる単位です。</p>
    ${yaku.map((y,i)=>{
      const p=puzzle(i)
      return `<article><div class="between">${chip('1翻'+(i===3?' / 組':''))}<small>${db.practice.includes(i)?'練習達成':db.studied.includes(i)?'学習中':'未学習'} ・ 実戦 ${db.hits[i]}回</small></div>
      <h2>${p.name} <small>${p.read}</small></h2><p>${p.cond}</p>${strip([...p.hand,p.win],'example')}
      <small>${p.call}　·　右端がアガリ牌</small><p>${p.tip}</p>${btn('stage:'+i,'この役を練習 '+icon('arrow'),'wide')}</article>`
    }).join('')}</div>${nav()}`
}
function drill(){
  const p=puzzle(stage),h=p.hand.concat(progress?p.win:'z4')
  return header(p.name+'の練習','book')+`<div class="wrap">${chip('固定練習 ・ 東家')}<h1>${p.read}</h1>
  ${coach([stage===0?'北を選んで「リーチ」を押そう。宣言と打牌を一緒に行うよ。':p.cond+' 北を捨ててテンパイにしよう。','次の自分の番。'+label(p.win)+'を引いたよ！ 役を確認してアガろう。',p.tip][progress])}
  <div class="dojo">${progress?strip(h,'split'):`<div class="pick split">${h.map((t,i)=>btn('train:'+i,tile(t),selected===i?'selected':'')).join('')}</div>`}
  ${progress===2?`<h2>ツモ！</h2>${score(h,{reach:stage===0?1:0}).hupai.map(x=>chip(x.name)).join(' ')}`:''}</div>
  <p class="feedback">${message}</p>
  ${!progress?btn('dropPractice',stage===0?'リーチして捨てる':'選んだ牌を捨てる','wide gold',selected<0?'disabled':''):progress===1?primary('complete','ツモでアガる'):primary('book','役図鑑へ戻る')}</div>`
}
function stats(){
 return header('学習記録')+`<div class="wrap"><h1>Lv. ${lv()}　${title()}</h1>${meter(xp()%100,100)}<p>累計 ${xp()} XP ・ 次のレベルまで ${100-xp()%100} XP</p>
 <article><h2>学習の歩み</h2>${[['入門ステップ',db.done.length,12],['基本の役の練習',db.practice.length,4],['実戦での基本役',db.hits.filter(Boolean).length,4]].map(([s,n,m])=>`<div class="between">${s}<b>${n} / ${m}</b></div>${meter(n,m)}`).join('')}
 <p>入門の初回クリアで10、役の初回達成で20、対戦で10、アガリでさらに30 XP。</p></article>
 <article><h2>先生付き対戦</h2>対戦 ${db.games}局　アガリ ${db.wins}回　ヒント ${db.hints}回<p>直近20局 ・ 固定練習は含みません</p>
 ${db.history.map(([w,pt,date])=>`<div class="history">${new Date(date*1000).toLocaleDateString('ja-JP')}　${w===null?'流局':people[w]+'のアガリ'}<b>${pt}点</b></div>`).join('')||'まだ記録はありません。'}</article>${primary('game',db.match?'対局を再開':'対戦してみる')}</div>${nav()}`
}
function settings(){
 return header('設定')+`<div class="wrap"><article><h2>対局の設定</h2>
 ${[['sound','効果音'],['vibrate','振動（対応端末）'],['motion','アニメーション']].map(([k,v])=>btn('toggle:'+k,v+'<b>'+(db[k]?'ON':'OFF')+'</b>','switch '+(db[k]?'on':''),'aria-pressed="'+db[k]+'"')).join('')}
 <label>先生のアドバイス<select id="guide">${['やさしく','標準','詳しく','ヒントを押したときだけ'].map((s,i)=>`<option value="${i}" ${db.guide===i?'selected':''}>${s}</option>`).join('')}</select></label>
 </article><article><h2>端末の記録</h2><p>このブラウザに保存します。機種変更やサイトデータの消去に備え、JSONを書き出してください。中断局も含みます。</p>
 ${btn('export','バックアップを書き出す','wide')}${btn('import','JSONから復元','wide')}<input type="file" hidden id="file" accept=".json,application/json">
 ${btn('undo','復元前の控えに戻す','wide')}</article>
 <article><h2>アプリについて</h2>MAHJONG QUEST　v${VERSION}<p>${cacheReady?'オフライン準備完了':'初回はオンラインで開いてください。'}　更新版はこのアプリのタブをすべて閉じて開き直すと反映されます。</p>
 ${installEvent?btn('install','アプリをインストール','wide gold'):''}
 <p>Android Chrome のメニューから「ホーム画面に追加」を選べます。</p>
 ${btn('rules','練習ルールと制限','wide')}<p>ゲームから学習記録を送信する機能はありません。GitHub Pages側で通常のアクセスログが残る場合があります。</p>
 <a href="./license.txt">@kobalab/majiang-core 1.4.1 · MIT</a></article></div>${nav()}`
}
function rulesPage(){
 return header('練習卓のルール',g&&g.phase!=='over'?'game':'home')+`<div class="wrap"><article>
 <h2>1局だけの門前練習</h2><p>${restrictions} 実際の4人麻雀では他の人の捨て牌をもらえる場面があります。今は引いて捨てる操作に集中します。</p>
 <h2>アガリの条件</h2><p>基本は3枚組が4つと同じ牌2枚。七対子と国士無双は例外です。役が1つ以上必要です。自分で引くとツモ、他の人が捨てた牌ならロンです。</p>
 <h2>リーチ</h2><p>あと1枚で完成するテンパイが条件。残り4枚以上、持ち点1,000点以上で、リーチできる牌を選んで宣言します。成立後は引いた牌だけを捨てられます。</p>
 <h2>フリテン</h2><p>待ちのどれかが自分の捨て牌にあると、すべての待ちでロン不可。形の完成牌を見送った場合も次の自分のツモまで、リーチ後なら局の終了までロン不可です。ツモはできます。</p>
 <h2>ドラと点数</h2><p>表示牌の次がドラ。9の次は1、東南西北と白發中はそれぞれ一周します。ドラだけでは役になりません。</p>
 <p>各25,000点。赤なし、一発・裏ドラあり。頭ハネで、ロンは捨てた人から順に最初の1人。途中流局・流し満貫・連荘なし。流局時はノーテン罰符計3,000点を精算し、場のリーチ棒は次局に持ち越しません。</p></article>${primary(db.match?'game':'home',db.match?'卓に戻る':'ホームへ')}</div>`
}
function board(){
 const last=g.log.at(-1)?.[0]
 return `<div class="felt">${g.players.map((p,i)=>`<div class="seat s${i} ${g.turn===i?'current':''}">
 <div class="tag"><em>${winds[i]}</em> ${people[i]}　${p.score.toLocaleString('ja-JP')}${p.reach?'<b>立直</b>':''}</div>
 ${i?'<div class="backs">'+'<i></i>'.repeat(p.hand.length)+'</div>':''}
 <div class="river">${p.river.map((t,k)=>`<span class="${p.reach===k+1?'side ':''}${last===i&&k===p.river.length-1?'last':''}">${tile(t)}</span>`).join('')}</div></div>`).join('')}
 <div class="middle"><b>東 1 局</b><span>残り <strong>${g.w.length}</strong> 枚</span><small>${g.players[0].river.length+(g.turn===0?1:0)} 巡目</small></div>
 <div class="indicator">表示牌${tile(g.dead[0])}<span>ドラ ${label(dora(g.dead[0]))}</span></div><div class="sticks">● × ${g.players.filter(p=>p.reach).length}</div></div>`
}
function result(){
 const {winner:w,from,value,hand,ready}=g.result,won=w===0
 return header('一局の振り返り')+`<div class="wrap"><article class="summary ${won?'won':''}">
 ${chip('東1局 ・ 練習卓')}<h1>${w===null?'流局':people[w]+'の'+(from===null?'ツモ':'ロン')+'！'}</h1>
 ${w===null?`山の牌を引き切りました。あなたは${ready[0]?'テンパイ':'ノーテン（あと1枚の形に届かず）'}でした。`:strip(hand,'split')+
 value.hupai.map(x=>chip(x.name+' '+(typeof x.fanshu==='number'?x.fanshu+'翻':'役満'))).join(' ')+
 `<h2>${value.defen.toLocaleString('ja-JP')} 点</h2>表ドラ表示 ${label(g.dead[0])}${g.players[w].reach?'　裏ドラ表示 '+label(g.dead[1]):''}<small>　供託は別に加算</small>`}
 ${g.players.map((p,i)=>`<div class="history">${winds[i]}　${people[i]} ${ready?.[i]?'テンパイ':''}<b>${p.score.toLocaleString('ja-JP')}　(${p.score>=25000?'+':''}${p.score-25000})</b></div>`).join('')}</article>
 ${coach((won?'アガリおめでとう！ 図鑑で今回の役を確認しよう。':from===0?'自分の捨て牌で相手がアガったよ。相手がリーチしたら、その人の捨て牌と同じ牌はその人へのロンを防げるよ。':g.players[0].reach?'リーチまで進めたね。次も待ちの種類を比べてみよう。':'次は同じ牌の組と連続する数字を残してみよう。')+' +'+(won?40:10)+' XP')}
 ${primary('again','もう一局')}${btn('home','ホームに戻る','wide')}</div>`
}
let cachedHand,options
function match(){
 if(g.phase==='over')return result()
 const p=g.players[0],mine=g.turn===0,ask=g.phase==='ask',v=view(g,0)
 const show=db.guide!==3||reveal,advanced=db.guide===2||detail
 if(mine&&cachedHand!==g.log){cachedHand=g.log;options=rank(v)}
 const list=mine?options:[],best=list[0],t=p.hand[selected],choice=list.find(x=>x.t===t)||best
 const can=list.some(x=>x.sh===0)&&v.left>=4&&!p.reach&&p.score>=1000
 const tsumo=mine&&selfWin(g),hot=g.players.findIndex((q,i)=>i&&q.reach)
 let note=people[g.turn]+'の番…',extra='',action=''
 if(ask){
   note=people[g.turn]+'が'+label(g.players[g.turn].river.at(-1))+'を捨てたよ。ロンでアガれるよ！'
   action=btn('pass','見送り')+btn('win','ロン！','gold')
 }else if(mine){
   const x=choice
   const blocked=x.sh===0&&x.useful.some(a=>p.river.includes(a)||a===x.t)
   note=tsumo?'アガリの形と役がそろったよ！ 「ツモ」を押そう。':p.reach?'リーチ中。引いた右端の牌を捨てよう。':declare?'光る候補から1枚選び、リーチを確定しよう。':
    !show?'牌を選び、もう一度タップで捨てよう。':
    t?label(t)+'（'+say(t)+'）を選択。'+(x.sh>best.sh?'捨てると完成が遠のくよ。':'もう一度押すと捨てるよ。'):
    'おすすめは '+label(best.t)+'。'+(best.sh===0?'捨てるとあと1枚で完成！':best.near===0?'仲間がいないので、ほかの組を残そう。':'次に手が進む牌を多く残せるよ。')
   if(show&&!tsumo){
     if(hot>0)extra+=people[hot]+'がリーチ。'+(v.rivers[hot].includes(x.t)?label(x.t)+'はこの人へのロンを防げるよ。':'その人の捨て牌と同じ牌なら、その人にはロンされないよ。')
     if(x.sh===0)extra+=' 待ち '+x.useful.map(label).join('・')+'。'+(blocked||p.miss?'フリテンでロン不可。ツモはOK。':can?'リーチ可能。宣言後は手を変えられないよ。':'')
     else if(db.guide===1)extra+=' 牌を2回タップで捨てよう。'
     if(advanced){
       const alt=list.filter(a=>a.sh===x.sh&&a.t!==x.t).slice(0,2)
       extra+=' '+label(x.t)+'を捨てると'+(x.sh?x.sh+'シャンテン（テンパイまで最短'+x.sh+'手）':'テンパイ')+'。有効牌は'+x.useful.length+'種、見えていない分は最大'+x.remain+'枚。'+(alt.length?'同じ距離の候補は'+alt.map(a=>label(a.t)+'（'+a.remain+'枚）').join('、')+'。':'')+
       (!can&&!p.reach?(v.left<4?'残り4枚未満はリーチ不可。':'テンパイする打牌がないのでリーチ不可。'):'')
     }
   }
   action=tsumo?btn('win','ツモ！','gold'):btn('hint',icon('bulb')+(detail?'閉じる':show?'理由':'ヒント'))+(!p.reach?btn('reach',declare?'取消':'リーチ',declare?'armed':'',can?'':'disabled'):'')
   if(!tsumo)action+=btn('discard',declare?'立直確定':t?label(t)+'を切る':'牌を選ぶ','gold',!t||declare&&!canReach(v,selected)?'disabled':'')
 }
 return `<div class="game">${header('先生付き対戦　·　鳴きなし')}
 ${board()}<div class="desk">
 ${coach(note+(extra?' <span>'+extra+'</span>':''))}${g.notice?'<p class="warn">'+g.notice+'</p>':''}
 <div class="between caption"><b>東　あなた（親）</b><span>${p.score.toLocaleString('ja-JP')} 点</span><small>${mine?'右端がツモ牌':'手牌'}</small></div>
 <div class="hand">${p.hand.map((a,i)=>btn('select:'+i,tile(a),[i===selected?'selected':'',i===13?'drawn':'',mine&&!tsumo&&(declare?canReach(v,i):show&&best.index===i)?'good':''].join(' '),`aria-label="${label(a)} ${say(a)}" ${!mine||p.reach&&i!==13?'disabled':''}`)).join('')}</div>
 <div class="actions turn">${action||'対戦相手が考えています…'}</div></div></div>`
}
function advance(){
  selected=-1;declare=false;reveal=false;detail=false;cachedHand=null
  if(g.phase==='over'){
    const r=g.result
    db.games++
    if(r.winner===0){
      db.wins++;sound(true)
      yaku.forEach((y,i)=>{if(r.value.hupai.some(h=>y[7].test(h.name)))db.hits[i]++})
    }
    db.history.unshift([r.winner,r.value?.defen||0,Math.floor(Date.now()/1000)])
    db.history.length=Math.min(20,db.history.length)
  }
  save();render()
}
function render(){
 clearTimeout(timer)
 document.body.classList.toggle('still',!db.motion)
 app.innerHTML=({home,tutor,book,drill,stats,settings,rules:rulesPage,game:match,
  list:()=>header('ステップ一覧')+'<div class="wrap">'+lessons.map(([n],i)=>section((i+1)+'　'+n,db.done.includes(i)?'クリア済み':'固定練習','lesson:'+i,db.done.includes(i)?'check':'leaf')).join('')+'</div>'})[page]()
 if(page==='game'&&g.phase==='play'&&g.turn)timer=setTimeout(()=>{passed=false;step(g);advance()},db.motion?440:120)
}
function go(p){
 page=p;selected=-1;cleared=false;message='';detail=false;reveal=false;declare=false
 render();window.scrollTo(0,0)
}
function complete(ok){
 const before=lv()
 if(!ok){message=['丸の数と色を見比べてみよう。','竹の棒が3本ある牌を探そう。','同じ赤い文字を探そう。','萬の上の数字が四になる牌だよ。','東の相方は同じ東だよ。','その牌を捨てると組が崩れるよ。右端の北を選ぼう。','同じ竹で4・5のとなりを探そう。','自分で引いた牌で完成したらツモだよ。','まだアガリの形ではないよ。宣言で役をつけよう。','役がないとロンできないよ。','チーは左の人から連番を作るとき。カンは同じ牌4枚だよ。'][lesson];return render()}
 const first=!db.done.includes(lesson)
 add(db.done,lesson);cleared=true;message=first?'+10 XP'+(lv()>before?'　レベルアップ！':''):'復習完了！'
 sound(true);save();render()
}
function put(){
 if(selected<0||declare&&!canReach(view(g,0),selected))return
 passed=false;discard(g,selected,declare);advance()
}
function apply(raw){
 const d=validate(raw)
 if(!confirm('対戦 '+d.games+'局、入門 '+d.done.length+'ステップの記録に置き換えますか？ 現在の記録は直前の控えに残します。'))return
 db=restore(localStorage,raw);locked=false;g=resume(db.match);passed=db.match?.passed||false;go('home');toast('復元しました')
}
app.onchange=async e=>{
 const el=e.target
 if(el.id==='guide'){db.guide=+el.value;save()}
 if(el.id==='file'&&el.files[0]){
  try{if(el.files[0].size>100000)throw Error();apply(await el.files[0].text())}
  catch{toast('形式・版または保存容量を確認してください。現在の記録はそのままです。')}
  el.value=''
 }
}
app.onclick=e=>{
 const b=e.target.closest('button[data-a]')
 if(!b||b.disabled)return
 const [act,value]=b.dataset.a.split(':'),i=+value
 if(act!=='toggle')sound()
 switch(act){
 case 'game':case 'again':
  if(!g||g.phase==='over'){
    const seed=crypto.getRandomValues(new Uint32Array(1))[0]
    g=seeded(seed);passed=false;db.match={seed};save()
  }
  return go('game')
 case 'select':
  if(selected===i)return put()
  selected=i;break
 case 'discard':return put()
 case 'reach':
  declare=!declare
  if(!canReach(view(g,0),selected))selected=-1
  break
 case 'win':win(g);return advance()
 case 'pass':pass(g);passed=true;return advance()
 case 'hint':if(!detail){db.hints++;save()}detail=!detail;reveal=detail;break
 case 'learn':lesson=Math.max(0,lessons.findIndex((_,j)=>!db.done.includes(j)));return go('tutor')
 case 'lesson':lesson=i;return go('tutor')
 case 'prev':case 'next':lesson+=act==='prev'?-1:1;return go('tutor')
 case 'answer':return complete(value===lessons[lesson][4])
 case 'pick':{
  const t=parse(lessons[lesson][lesson===5?2:3])[i]
  if(lesson===5&&selected!==i){selected=i;message=label(t)+'を選択中。もう一度押して確定。';break}
  return complete(lessons[lesson][4].split(' ').includes(t))
 }
 case 'stage':stage=i;progress=0;add(db.studied,i);save();return go('drill')
 case 'train':selected=i;message=label(puzzle(stage).hand.concat('z4')[i])+'を選択中';break
 case 'dropPractice':
  if(selected!==13){message='その牌は完成形に使おう。仲間がない北を探してね。';break}
  progress=1;message='待ち牌　'+waits(puzzle(stage).hand).map(label).join('・');break
 case 'complete':{
  const q=puzzle(stage)
  if(!score([...q.hand,q.win],{reach:stage===0?1:0})?.hupai.some(h=>yaku[stage][7].test(h.name)))return
  progress=2;message=db.practice.includes(stage)?'復習完了！':'+20 XP　役を達成！'
  add(db.practice,stage);sound(true);save();break
 }
 case 'toggle':db[value]=!db[value];save();sound();break
 case 'export':{
  const link=document.createElement('a')
  link.download='mahjong-quest-'+Date.now()+'.json'
  link.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}))
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);return
 }
 case 'import':return document.querySelector('#file').click()
 case 'undo':try{apply(localStorage.getItem(key+'.previous'))}catch{toast('復元できる控えがありません。')}return
 case 'install':installEvent?.prompt();installEvent=null;break
 default:return go(act)
 }
 render()
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;if(page==='settings')render()})
render()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>{
 cacheReady=true;if(page==='home'||page==='settings')render()
}).catch(()=>toast('オフライン準備に失敗。通信環境を確認してください。'))
