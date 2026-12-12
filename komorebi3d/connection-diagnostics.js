// Bounded, deduplicated diagnostic text. No UI overlay or per-frame log growth.
export function createConnectionDiagnostics(publish){
 const viewport={},draw={},recent=[];
 let last='',connection=[];
 function flush(){
  const text=['Builder診断',...['A','B'].map(side=>side+': '+(viewport[side]||'地図未確認')+' / '+(draw[side]||'描画未確認')),...connection,...recent].join('\n');
  if(text!==last){last=text;publish(text);}
 }
 return {
  startAttempt(){connection=[];this.reset();},
  phase(event,detail=''){connection.push(event+(detail?' : '+detail:''));if(connection.length>12)connection.shift();flush();},
  reset(){for(const side of ['A','B']){delete viewport[side];delete draw[side];}recent.length=0;last='';flush();},
  record(e){
   if(e.event==='viewport'){viewport[e.side]=e.ready?e.source+' / '+e.tileId+(e.buildings==='on-demand'?' / 対象のみ取得':' / 建物 '+e.buildings+' / ラベル '+e.labels):'対象地図なし・準備中';if(!e.ready)delete draw[e.side];}
   else if(e.event==='draw'){const s=e.stats||{};draw[e.side]='表示 '+(s.shown??'?')+' / 画面内 '+(s.inView??'?')+' / 候補 '+(s.inRange??'?')+' / 非表示 '+Boolean(e.hidden);}
   else {recent.push(e.event+(e.zone?' '+e.zone:'')+(e.side?' '+e.side:'')+('tracked'in e?' tracked='+e.tracked:'')+('blocked'in e?' blocked='+e.blocked:'')+(Number.isFinite(e.distance)?' 移動='+e.distance.toFixed(1)+'px':'')+('hidden'in e?' hidden='+e.hidden:''));if(recent.length>8)recent.shift();}
   flush();
  }
 };
}
