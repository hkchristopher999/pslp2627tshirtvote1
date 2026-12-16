'use strict';
const CLASSES=['PNA','PNB','PNC','PND','K1A','K1B','K1C','K1D','K2A','K2B','K2C','K2D','K2E','K2F','K3A','K3B','K3C','K3D'];
const NAMES=['廣州吉川服飾有限公司','4orsports Production','印衫研究所'];
const $=id=>document.getElementById(id);
const state={classId:null,saved:null,dirty:false,tab:'input'};
const fmt=n=>Number(n).toLocaleString('zh-HK');
function status(id,content='',kind='') {const el=$(id);el.textContent=content;el.className='status'+(kind?' '+kind:'');}
function busy(id,on){$(id).disabled=on;}
async function api(path,options={}){
  let response;
  try{response=await fetch(path,{credentials:'same-origin',cache:'no-store',headers:{'Accept':'application/json',...(options.body?{'Content-Type':'application/json'}:{})},...options});}
  catch{throw new Error('未能連接網站伺服器，請檢查網絡及 Vercel 設定。');}
  let data;
  try{data=await response.json();}catch{throw new Error('伺服器回應無效，請確認網站 API 已部署。');}
  if(!response.ok)throw new Error(data.error||`伺服器出錯（${response.status}）`);
  return data;
}
function formValues(){
  const values=[];
  for(let i=0;i<3;i++){
    const input=$('votes-'+i);
    if(!input.checkValidity()) throw new Error(`請正確輸入${NAMES[i]}的票數（0 至 99,999）。`);
    const v=Number(input.value);
    if(input.value.trim()===''||!Number.isInteger(v)||v<0||v>99999) throw new Error(`請正確輸入${NAMES[i]}的票數。`);
    values.push(v);
  }
  return values;
}
function updateCounts(){
  let current=[];
  try{current=formValues()}catch{current=Array.from({length:3},(_,i)=>Number($('votes-'+i).value)||0);}
  $('current-total').textContent=fmt(current.reduce((a,b)=>a+b,0));
  state.dirty=JSON.stringify(current)!==JSON.stringify(state.saved||[0,0,0]);
  $('dirty-indicator').textContent=state.dirty?'有未儲存的修改':'沒有未儲存的修改';
}
function fillVotes(votes){
  const data=votes||[0,0,0];
  data.forEach((v,i)=>{$('votes-'+i).value=String(v)});
  state.saved=votes?votes.slice():null;
  updateCounts();state.dirty=false;
  $('dirty-indicator').textContent=votes?'已讀取上次儲存的票數':'本班尚未填報，請輸入票數';
}
function loggedOut(){
  state.classId=null;state.saved=null;state.dirty=false;
  $('login-area').hidden=false;$('work-area').hidden=true;$('work-area').classList.remove('active');
  $('password').value='';
}
async function loggedIn(classId){
  const rec=await api('/api/supplier-votes');
  state.classId=classId;
  $('class-avatar').textContent=classId;
  $('class-label').textContent=classId+' 班代表';
  $('saved-status').textContent=rec.votes?`上次儲存：${formatDate(rec.updatedAt)}`:'尚未提交供應商投票';
  fillVotes(rec.votes);
  $('login-area').hidden=true;$('work-area').hidden=false;$('work-area').classList.add('active');
  status('login-status');status('save-status');
  activate('input',false);
}
function formatDate(date){
  if(!date)return '未有紀錄';
  const d=new Date(date);return Number.isNaN(d.getTime())?'已儲存':d.toLocaleString('zh-HK',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Hong_Kong'});
}
async function login(event){
  event.preventDefault();status('login-status');busy('login-button',true);
  const classId=$('class-select').value;
  try{
    await api('/api/login',{method:'POST',body:JSON.stringify({classId,password:$('password').value})});
    await loggedIn(classId);
    $('password').value='';
  }catch(error){status('login-status',error.message,'error')}
  finally{busy('login-button',false)}
}
async function logout(){
  if(state.dirty && !confirm('有未儲存的票數修改，確定登出嗎？'))return;
  try{await api('/api/logout',{method:'POST'});loggedOut();}
  catch(error){status('save-status',error.message,'error')}
}
async function save(event){
  event.preventDefault();status('save-status');let votes;
  try{votes=formValues()}catch(error){status('save-status',error.message,'error');return;}
  busy('save-button',true);
  try{
    const saved=await api('/api/supplier-votes',{method:'PUT',body:JSON.stringify({votes})});
    fillVotes(saved.votes);
    $('saved-status').textContent=`上次儲存：${formatDate(saved.updatedAt)}`;
    status('save-status','已成功儲存本班票數，總結果已重新計算。','success');
    await activate('result',false);
  }catch(error){status('save-status',error.message,'error');if(error.message.includes('重新登入'))loggedOut()}
  finally{busy('save-button',false)}
}
function renderResults(data){
  if(!Array.isArray(data.totals)||data.totals.length!==3) throw new Error('投票結果格式不正確');
  const totals=data.totals,grand=data.grandTotal;
  $('submitted-classes').textContent=`${data.submittedClasses} / ${CLASSES.length}`;
  $('total-votes').textContent=fmt(grand);
  const highest=Math.max(...totals);
  const winners=totals.map((n,i)=>({n,i})).filter(item=>item.n===highest);
  $('leader').textContent=highest===0?'暫無':winners.length===1?`供應商 ${winners[0].i+1}`:`${winners.length} 間並列`;
  const ranked=totals.map((n,i)=>({n,i})).sort((a,b)=>b.n-a.n||a.i-b.i);
  $('result-list').replaceChildren();
  for(const [i,item] of ranked.entries()){
    const rank=1+ranked.filter(other=>other.n>item.n).length;
    const node=document.createElement('div');node.className='result';
    const rankEl=document.createElement('span');rankEl.className='rank'+(rank===1&&item.n>0?' top':'');rankEl.textContent=String(rank);
    const name=document.createElement('div');name.className='rname';name.textContent=NAMES[item.i];
    const track=document.createElement('div');track.className='track';track.setAttribute('role','meter');track.setAttribute('aria-label',NAMES[item.i]+' 得票');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax',String(Math.max(1,highest)));track.setAttribute('aria-valuenow',String(item.n));
    const bar=document.createElement('div');bar.className='fill'+(item.n>0&&item.n===highest?' best':'');bar.style.width=(item.n/Math.max(1,highest)*100)+'%';track.append(bar);
    const val=document.createElement('div');val.className='vote-num';val.textContent=fmt(item.n)+' 票';const pct=document.createElement('span');pct.textContent=(grand?item.n/grand*100:0).toFixed(1)+'%';val.append(pct);
    node.append(rankEl,name,track,val);$('result-list').append(node);
  }
  $('class-grid').replaceChildren();
  for(const id of CLASSES){
    const rec=data.classes?.[id];const done=!!rec?.submitted;
    const chip=document.createElement('div');chip.className='class'+(done?' done':'');
    const title=document.createElement('span');title.textContent=id;
    const label=document.createElement('small');label.textContent=done?'已填報':'未填報';
    chip.append(title,label);if(done)chip.title=`更新於 ${formatDate(rec.updatedAt)}`;
    $('class-grid').append(chip);
  }
  $('update-time').textContent=`頁面結果更新於 ${new Date().toLocaleTimeString('zh-HK',{hour:'2-digit',minute:'2-digit'})}。可按「更新結果」取得其他班別最新票數。`;
}
async function refresh(){
  busy('refresh-button',true);status('result-status');
  try{renderResults(await api('/api/supplier-summary'))}
  catch(error){status('result-status',error.message,'error');if(error.message.includes('重新登入'))loggedOut()}
  finally{busy('refresh-button',false)}
}
async function activate(tab,checkDirty=true){
  if(tab==='result'&&checkDirty&&state.dirty&&!confirm('有未儲存的修改，現在查看結果將不會包括這些修改。確定繼續嗎？'))return;
  state.tab=tab;
  $('input-area').hidden=tab!=='input';$('result-area').hidden=tab!=='result';
  $('input-tab').classList.toggle('active',tab==='input');$('result-tab').classList.toggle('active',tab==='result');
  $('input-tab').setAttribute('aria-selected',String(tab==='input'));
  $('result-tab').setAttribute('aria-selected',String(tab==='result'));
  if(tab==='result')await refresh();
}
async function boot(){
  for(const id of CLASSES){const el=document.createElement('option');el.value=id;el.textContent=id;$('class-select').append(el)}
  $('login-form').addEventListener('submit',login);
  $('vote-form').addEventListener('submit',save);
  $('logout-button').addEventListener('click',logout);
  $('input-tab').addEventListener('click',()=>activate('input'));
  $('result-tab').addEventListener('click',()=>activate('result'));
  $('refresh-button').addEventListener('click',refresh);
  $('reset-button').addEventListener('click',()=>{
    if(state.dirty&&!confirm('確定還原本班未儲存的修改嗎？'))return;
    fillVotes(state.saved);status('save-status','已還原至上次儲存的票數。','success');
  });
  for(let i=0;i<3;i++)$('votes-'+i).addEventListener('input',()=>{updateCounts();status('save-status')});
  window.addEventListener('beforeunload',e=>{if(state.dirty){e.preventDefault();e.returnValue=''}});
  try{
    const me=await api('/api/me');
    if(me.authenticated)await loggedIn(me.classId);
  }catch(error){status('login-status',error.message,'error')}
}
boot();
