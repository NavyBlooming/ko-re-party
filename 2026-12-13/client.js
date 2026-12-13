const done={};let canWrite=false,ws=null,retry=0;
function renderHome(){const parts=[];
 if(Q.jp)parts.push('醤油（大さじ'+Q.jp+'）','みりん（大さじ'+Q.jp+'）');
 if(Q.jp||Q.fr)parts.push('砂糖（大さじ'+(Q.jp+2*Q.fr)+'ほど。照り焼きとフランス）');
 if(Q.de)parts.push('ケチャップ（大さじ'+3*Q.de+'ほど。ドイツのソース）');
 $('homeNote').textContent=parts.length?'持参で足りるので買わないもの：'+parts.join('・'):''}
function renderList(){renderHome();
 $('list').innerHTML=S.map(g=>{const rows=g.i.filter(([id])=>shopVisible(id));
  return rows.length?`<p class="grp">${g.g}</p><ul class="items">${rows.map(([id,t])=>`<li><label id="row-${id}"><input type="checkbox" id="chk-${id}" data-k="${id}"><span><span class="t">${t}</span> <span class="q">${shopQty(id)}</span>${flags(id)}</span></label></li>`).join('')}</ul>`:''}).join('');
 paint()}
function paint(){let c=0,total=0;ALL.forEach(([id])=>{if(!shopVisible(id))return;total++;const on=!!done[id];c+=on;
  const b=$('chk-'+id);if(b){b.checked=on;$('row-'+id).classList.toggle('done',on)}});
 $('of').textContent=`/ ${total} 品 買った`;
 $('cnt').textContent=c;$('navcnt').textContent=c+'/'+total;$('bar').style.width=(total?c/total*100:0)+'%';$('complete').hidden=!(total&&c===total)}
function say(t,w){const s=$('status');s.textContent=t;s.classList.toggle('warn',!!w)}
let toastTimer=null;
function toast(msg){const el=$('toast');el.textContent=msg;el.classList.add('show');
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2200)}
function applyQty(id,n,send){
 Q[id]=n;
 $('totalPizzas').textContent='全'+totalQty()+'枚';
 $('totalBar').innerHTML='合計 <b>'+totalQty()+'</b> 枚';
 syncQtyInputs();renderList();pick(cur);
 if(send)ws.send(JSON.stringify({t:'qty',id,n}))}
renderList();

document.addEventListener('submit',e=>{
 const f=e.target.closest('[data-qty]');if(!f)return;e.preventDefault();
 const id=f.dataset.qty,input=f.querySelector('input');
 let n=parseInt(input.value,10);
 if(!Number.isFinite(n))n=Q[id];
 n=Math.min(20,Math.max(0,n));input.value=n;delete input.dataset.dirty;
 if(n===Q[id])return;
 if(!canWrite||!ws||ws.readyState!==1){input.value=Q[id];
  say('つながっていないので、枚数を元に戻しました。つながり直してから適用してください。',true);return}
 applyQty(id,n,true);
 const p=P.find(q=>q.id===id);
 toast(p.c+' '+n+'枚にしました（合計'+totalQty()+'枚）');
 const btn=document.querySelector('[data-qty="'+id+'"] button');
 if(btn){const setBtn=(txt,done)=>{btn.classList.toggle('done',done);
   btn.innerHTML='<span class="flip">'+txt+'</span>'};
  setBtn('完了',true);
  setTimeout(()=>setBtn('適用',false),1500)}
 say('枚数を全員に共有しました。買い物リストの分量も更新されています。')});

$('list').addEventListener('change',e=>{const k=e.target.dataset.k;if(!k)return;
 if(!canWrite||ws.readyState!==1){paint();say('つながっていないので、チェックを元に戻しました。つながり直してから押してください。',true);return}
 done[k]=e.target.checked;paint();ws.send(JSON.stringify({id:k,done:e.target.checked}))});

function listText(onlyLeft){return '7カ国ピザ 買い物リスト（全'+totalQty()+'枚分）'+(onlyLeft?'（まだのもの）':'')+'\n'+S.map(g=>{const rows=g.i.filter(([id])=>shopVisible(id)&&(!onlyLeft||!done[id])).map(([id,t])=>`・${t} ${shopQty(id)}${!onlyLeft&&done[id]?' ✓':''}`);return rows.length?`\n■${g.g}\n${rows.join('\n')}`:''}).join('')}
async function copy(onlyLeft){const txt=listText(onlyLeft),m=$('toolmsg'),box=$('copybox');
 try{await navigator.clipboard.writeText(txt);box.hidden=true;m.textContent='コピーしました。LINE などに貼り付けられます。'}
 catch(e){box.value=txt;box.hidden=false;box.focus();box.select();m.textContent='自動でコピーできませんでした。下の文字を長押しか Ctrl+C でコピーしてください。'}}
$('copyLeft').addEventListener('click',()=>copy(true));
$('copyAll').addEventListener('click',()=>copy(false));

function connect(){
 const t=setTimeout(()=>say('共有のチェック状態にまだ届きません。電波の良い所で開き直してください。',true),10000);
 ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+location.pathname.replace(/\/$/,'')+'/ws');
 ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}
  if(m.t==='all'){clearTimeout(t);retry=0;for(const k in done)delete done[k];Object.assign(done,m.checks);
   if(m.qty)for(const k in Q)if(Number.isInteger(m.qty[k]))Q[k]=m.qty[k];
   canWrite=true;say('チェックと枚数はページを開いている全員に共有されます。');
   $('totalPizzas').textContent='全'+totalQty()+'枚';
   $('totalBar').innerHTML='合計 <b>'+totalQty()+'</b> 枚';syncQtyInputs();renderList();pick(cur)}
  else if(m.t==='set'){done[m.id]=m.done;paint()}
  else if(m.t==='qty'&&m.id in Q&&Number.isInteger(m.n)&&Q[m.id]!==m.n){applyQty(m.id,m.n,false)}};
 ws.onclose=()=>{clearTimeout(t);canWrite=false;paint();
  if(document.hidden)return;
  say('つながり直しています…',true);setTimeout(connect,Math.min(1000*2**retry++,15000))};
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ws&&ws.readyState===3){retry=0;connect()}});
connect();
