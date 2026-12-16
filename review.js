'use strict';
const pendingStates=['框架外待议','证据不足','旧版待核'];
const prompts={
  '数学问题解决':'学生怎样表示问题、尝试或解释？区分答案和推理。',
  '元认知和求助':'学生如何判断自己的理解或寻求支持？表达困难未必在求助。',
  '学习投入':'结合前后文看参与的变化，避免仅凭短答、错答或表情判断投入。',
  '话语与互动':'学生在回应什么，如何推进或改变交流？',
  '框架外待议':'保留可能超出五个维度的现象，暂不纳入类别统计。',
  '证据不足':'记录无法确定的地方，留待复核。不要补写未观察到的行为。',
  '旧版待核':'请重新选择学生证据和维度，或暂存为待议。'
};
const blockCache=new Map();
function blockInfo(c) {
  if (!blockCache.has(c.id)) {
    let count=0, last='';
    const map=new Map();
    for (const m of c.messages) {
      if (m.role==='S') {
        if (last!=='S') count++;
        map.set(m.seq,'B'+String(count).padStart(2,'0'));
      }
      last=m.role;
    }
    blockCache.set(c.id,{map,count});
  }
  return blockCache.get(c.id);
}
function blocksOf(r) {
  const map=blockInfo(byId.get(r.sid)).map;
  return unique(r.seq.map(n=>map.get(n)).filter(Boolean));
}
const studentSeq=(sid,n)=>blockInfo(byId.get(sid)).map.has(n);
const isPending=r=>pendingStates.includes(r.dim);
const hasPending=sid=>forSession(sid).some(isPending);
const accepted=()=>person.records.filter(r=>!isPending(r));
function reviewState(sid) {
  const rows=forSession(sid);
  if (rows.some(isPending)) return '待核';
  if (person.done[sid]) return rows.length?'已完成':'已审无证据';
  return rows.length || person.drafts[sid] ? '审阅中':'未审';
}
function priorOptions(c,seq) {
  const map=blockInfo(c).map;
  // Earlier blocks are possible anchors. Only the researcher can confirm the relationship.
  return c.messages.filter(m=>m.role==='S' && m.seq<seq[0] && map.get(m.seq)!==map.get(seq[0]));
}
function validFeedback(c,r) {
  return r.verified===true && ['即时回应','后续表现'].includes(r.stage) &&
    priorOptions(c,r.seq).some(m=>m.seq===r.prior);
}
function drawFeedback() {
  $('feedback').hidden=draft.dim!=='反馈';
  if ($('feedback').hidden) return;
  const opts=priorOptions(current,draft.seq);
  const msg=!draft.seq.length?'请先选择反馈后的学生消息':opts.length?'选择此前的学生消息':'没有更早的学生块，请核对选段';
  $('prior').replaceChildren(new Option(msg,''),...opts.map(m=>
    new Option(tag(m)+' · '+m.text.slice(0,60),String(m.seq))));
  $('prior').value=draft.prior?String(draft.prior):'';
  $('beforeText').textContent=opts.find(m=>m.seq===draft.prior)?.text||'';
  $('stage').value=draft.stage||'';
  $('stage').disabled=!!draft.after;
  $('verified').checked=!!draft.verified;
  $('verified').disabled=!draft.prior || !draft.stage;
}
function invalidateEvidence() {
  draft.verified=false;
  if (!priorOptions(current,draft.seq).some(m=>m.seq===draft.prior)) draft.prior=0;
}
function chooseDim(name) {
  if (draft.after) return toast('关联后续仅用于当前反馈序列，其他观察请另建记录');
  draft.dim=draft.dim===name?'':name;
  Object.assign(draft,{verified:false,stage:'',prior:0});
  updateDraft();
  drawDimensions();
}
function sameSequence(r) {
  const linked=forSession(current.id).filter(t=>t.event===r.event && t.dim==='反馈' && t.id!==r.editId);
  if (!linked.length) return true;
  return linked.every(t=>t.prior===r.prior &&
    (t.stage===r.stage || (r.stage==='后续表现' ? r.seq[0]>Math.max(...t.seq) : t.seq[0]>Math.max(...r.seq))));
}
function bindReview() {
  $('outside').onclick=()=>chooseDim(pendingStates[0]);
  $('unclear').onclick=()=>chooseDim(pendingStates[1]);
  $('prior').onchange=()=>{
    draft.prior=Number($('prior').value);
    invalidateEvidence();
    updateDraft();
    drawFeedback();
  };
  $('stage').onchange=()=>{
    draft.stage=$('stage').value;
    draft.verified=false;
    updateDraft();
    drawFeedback();
  };
  $('verified').onchange=()=>{draft.verified=$('verified').checked;updateDraft();};
  $('pendingLink').onclick=()=>{
    $('filterStatus').value='pending';
    $('findCase').value='';
    $('openList').onclick();
  };
}
function categoryId(p,dim,category) {
  if (!category || !dimensions.includes(dim)) return '';
  const k=JSON.stringify([dim,category]);
  return p.categories[k] ||= crypto.randomUUID();
}
function auditChange(kind,before,after,reason='') {
  const r=after||before;
  person.log.push({at:new Date().toISOString(),kind,sid:r.sid,id:r.id,reason,
    before:before?structuredClone(before):null,after:after?structuredClone(after):null});
}
function migrateProfile(p) {
  if (p.schema===2) return p;
  if (p.schema!==undefined) throw Error('未知版本');
  Object.assign(p,{schema:2,uid:crypto.randomUUID(),categories:{},log:[]});
  function upgrade(r,sid,partial) {
    if (!byId.has(sid) || r.seq.some(n=>!byId.get(sid).messages.some(m=>m.seq===n))) throw Error();
    const seq=r.seq.filter(n=>studentSeq(sid,n));
    if (seq.length!==r.seq.length || r.dim==='反馈') {
      r.oldDim=r.dim;
      r.dim='旧版待核';
      delete p.done[sid];
    }
    Object.assign(r,{seq,prior:0,stage:'',verified:false});
    if (!partial) {
      r.event=r.id;
      r.categoryId=categoryId(p,r.dim,r.category);
    }
  }
  for (const r of p.records) upgrade(r,r.sid,false);
  for (const [sid,d] of Object.entries(p.drafts)) {
    upgrade(d,sid,true);
    delete p.done[sid];
    if (d.editId) d.event=p.records.find(r=>r.id===d.editId)?.event;
  }
  // An old zero-record completion did not explicitly confirm absence of evidence.
  for (const sid of Object.keys(p.done)) if (!p.records.some(r=>r.sid===sid)) delete p.done[sid];
  return p;
}
