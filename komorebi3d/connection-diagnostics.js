// Bounded, deduplicated diagnostic text. No UI overlay or per-frame log growth.
export function createConnectionDiagnostics(publish){
 const viewport={},draw={},recent=[];
 let last='',connection=[],logoReport=[];
 function flush(){
  const text=['Builder診断',...['A','B'].map(side=>side+': '+(viewport[side]||'地図未確認')+' / '+(draw[side]||'描画未確認')),...connection,...recent,...logoReport].join('\n');
  if(text!==last){last=text;publish(text);}
 }
 return {
  startAttempt(){connection=[];this.reset();},
  phase(event,detail=''){connection.push(event+(detail?' : '+detail:''));if(connection.length>12)connection.shift();flush();},
  reset(){for(const side of ['A','B']){delete viewport[side];delete draw[side];}recent.length=0;logoReport=[];last='';flush();},
  record(e){
   if(e.event==='viewport'){viewport[e.side]=e.ready?e.source+' / '+e.tileId+(e.buildings==='on-demand'?' / 対象のみ取得':' / 建物 '+e.buildings+' / ラベル '+e.labels):'対象地図なし・準備中';if(!e.ready)delete draw[e.side];}
   else if(e.event==='preview-logos'){
    const list=ids=>ids?.length?ids.join(', '):'なし';
    const describe=(name,p)=>[name+' '+p.key,'候補: '+list(p.candidates),'反映済: '+list(p.applied),'看板: '+list(p.faces),'テナント: '+p.tenants.map(t=>t.name+' ('+t.id+' / level '+(t.level??'?')+')').join(', ')];
    logoReport=['【ロゴ診断】','通常マップ: 反映済 '+list(e.map?.applied),'待機 '+list(e.map?.pending),'看板 '+list(e.map?.faces),'画像失敗 A: '+list(e.resources?.A)+' / B: '+list(e.resources?.B),...describe('プレビューA',e.before),...describe('プレビューB',e.after)];
   }
   else if(e.event==='floor-editor-error'){recent.push('平面図 '+(e.side??'')+' '+e.stage+' : '+e.message);if(recent.length>8)recent.shift();}
   else if(e.event==='draw'){const s=e.stats||{};draw[e.side]='表示 '+(s.shown??'?')+' / 画面内 '+(s.inView??'?')+' / 候補 '+(s.inRange??'?')+' / 非表示 '+Boolean(e.hidden);}
   else {recent.push(e.event+(e.zone?' '+e.zone:'')+(e.side?' '+e.side:'')+('tracked'in e?' tracked='+e.tracked:'')+('blocked'in e?' blocked='+e.blocked:'')+(Number.isFinite(e.distance)?' 移動='+e.distance.toFixed(1)+'px':'')+('hidden'in e?' hidden='+e.hidden:''));if(recent.length>8)recent.shift();}
   flush();
  }
 };
}
