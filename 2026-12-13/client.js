const done={};let canWrite=false,ws=null,retry=0;
function renderHome(){const parts=[];
 if(Q.jp)parts.push('醤油（大さじ'+Q.jp+'）','みりん（大さじ'+Q.jp+'）');
 if(Q.jp||Q.fr)parts.push('砂糖（大さじ'+(Q.jp+2*Q.fr)+'ほど。'+(Q.jp&&Q.fr?'照り焼きとフランス':Q.jp?'照り焼き用':'フランス用')+'）');
 if(Q.de)parts.push('ケチャップ（大さじ'+3*Q.de+'ほど。ドイツのソース）');
 $('homeNote').textContent=parts.length?'持参で足りるので買わないもの：'+parts.join('・'):''}
function renderPlan(){const q=Q,total=totalQty();
 const before=q.uk+q.it+q.us+q.jp+q.de;
 const bakeMin=before*4, ruReady=75;
 const order=['uk','it','us','jp','de'].filter(c=>q[c]>0).map(c=>P.find(p=>p.id===c).c).join('→');
 const prep=[q.jp?'日本の鶏を照り焼きに（約15分、市販品なら切るだけ）':'',q.uk?'イギリスの具を切る':'',q.de?'ドイツのカレー入りケチャップを混ぜて、ソーセージを輪切り':''].filter(Boolean).join('。');
 const bakeStep=['20分〜','焼き始める（'+(q.ru?'ロシア前 ':'')+before+'枚）',order+'の順。2枚目がある国は、1周目のあとに続けて焼きます。1枚約4分（焼き2〜3分＋トッピング・出し入れ・カット）で、'+before+'枚なら約'+bakeMin+'分。'+(q.uk?'イギリスを焼く間に目玉焼きを作ります。':'')];
 const steps=[];
 if(q.ru)steps.push(
  ['着いたら','ロシアの牛肉を電気圧力鍋に仕掛ける','昇圧・加圧25分・自然減圧・煮詰めまで70〜80分ほど。同時に窯の予熱も始めます（450℃まで約15分目安）。'],
  ['〜20分','圧力鍋の間に下ごしらえ',prep?prep+'。':'窯の予熱を待ちます。']);
 else steps.push(['着いたら','窯の予熱と下ごしらえ','窯を450℃まで予熱します（約15分目安）。'+(prep?prep+'。':'')]);
 if(before)steps.push(bakeStep);
 if(q.ru)steps.push(
  [(20+bakeMin)+'分〜','焼けた'+before+'枚を食べながら待つ','圧力鍋の減圧が終わったら、肉をほぐしてデミグラスソースを加え、濃いめに煮詰めます。'],
  [ruReady+'分〜','ロシアを焼く（'+q.ru+'枚）','圧力鍋が仕上がる頃です。サワークリームは焼き上がってからのせます。']);
 if(q.fr)steps.push(['締め','フランスのデザートピザ（'+q.fr+'枚）','りんごは色が変わるので、焼く直前に切ります。']);
 $('planSteps').innerHTML=steps.map(([w,b,txt])=>'<li><span class="when num">'+w+'</span><div><b>'+b+'</b><p>'+txt+'</p></div></li>').join('');
 $('planTotal').textContent=total}
function renderList(){renderHome();renderPlan();$('perPerson').textContent=totalQty();$('perPersonN').textContent=(totalQty()/10).toFixed(1);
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
const qtyLog=[];
function logQty(id,from,to,who){const time=new Date().toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'});
 const name=(P.find(p=>p.id===id)||{}).c||id;
 qtyLog.unshift(time+' '+name+' '+from+'枚→'+to+'枚（'+who+'）');
 const el=$('qtyHistory');if(el)el.textContent=qtyLog.slice(0,8).join(' ／ ')}
function applyQty(id,n,send){
 const from=Q[id];Q[id]=n;
 if(from!==n)logQty(id,from,n,send?'自分':'ほかの人');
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
