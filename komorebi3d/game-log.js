// Bounded, session-only game log. No per-frame logging.
export function mountGameLog(host,build){
 const doc=host.ownerDocument, rows=[];
 const root=doc.createElement('div');
 root.className='komo-game-log';
 root.innerHTML=`<style>
 .komo-game-log{position:absolute;right:8px;top:48px;z-index:30;color:#eafff5;font:12px/1.5 system-ui;touch-action:auto;max-width:calc(100% - 16px)}
 .komo-game-log [hidden]{display:none!important}
 .komo-game-log button{color:#bdf9ef;background:#102920a8;border:1px solid #59dfe6;border-radius:8px;padding:6px 10px;font:inherit;touch-action:manipulation}
 .komo-game-log section{box-sizing:border-box;width:min(390px,85vw);padding:9px;border:1px solid #59dfe6;border-radius:12px;background:linear-gradient(160deg,#152c26b8,#091a1799);box-shadow:inset 0 0 9px #59dfe622}
 .komo-game-log header{display:flex;align-items:center;gap:6px;margin-bottom:6px}
 .komo-game-log header strong{flex:1;color:#8aeeed}
 .komo-game-log pre{max-height:35vh;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;white-space:pre-wrap;overflow-wrap:anywhere;margin:0;font:11px/1.55 monospace}
 .komo-game-log pre div{padding:3px 5px;border-left:1px solid #59dfe6;background:#0d424b33}
 .komo-game-log pre div[data-level=warn]{color:#ffe39a;border-color:#ffe39a}
 .komo-game-log pre div[data-level=error]{color:#ffb0ad;border-color:#ff9d94}
 </style><button type="button" data-open>ログ</button><section hidden aria-label="ログ"><header><strong>ログ</strong><button type="button" data-copy>コピー</button><button type="button" data-clear>クリア</button><button type="button" data-close aria-label="閉じる">×</button></header><pre></pre></section>`;
 host.append(root);
 root.querySelector('header strong').textContent='ログ / '+build;
 const panel=root.querySelector('section'),open=root.querySelector('[data-open]'),body=root.querySelector('pre');
 function show(value){panel.hidden=!value;open.hidden=value;}
 function write(message,level='info'){
  const line=doc.createElement('div');line.dataset.level=level;
  line.textContent='['+new Date().toLocaleTimeString('ja-JP',{hour12:false})+'] '+String(message).slice(0,1500);
  rows.push(line);body.append(line);
  if(rows.length>200)rows.shift().remove();
  if(level!=='info')show(true);
  body.scrollTop=body.scrollHeight;
 }
 open.onclick=()=>show(true);root.querySelector('[data-close]').onclick=()=>show(false);
 root.querySelector('[data-clear]').onclick=()=>{rows.length=0;body.replaceChildren();};
 root.querySelector('[data-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(['Build: '+build,...rows.map(r=>r.textContent)].join('\n'));}catch(e){write('コピー失敗: '+e.message,'error');}};
 for(const type of ['pointerdown','pointerup','click','touchstart','touchmove','touchend','wheel'])root.addEventListener(type,e=>e.stopPropagation());
 write('Build: '+build);
 return {write};
}
