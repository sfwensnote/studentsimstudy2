'use strict';
const dimensions = ['数学问题解决','元认知和求助','学习投入','话语与互动','反馈'];
const byId = new Map(cases.map(c => [c.id,c]));
const dataset = 'studentsimstudy2-dev60-v1';
const legacyKey = dataset + ':local';
const key = dataset + ':review-v2';
const emptyDraft = () => ({seq:[],dim:'',prior:0,stage:'',verified:false,observation:'',category:'',memo:''});
const newProfile = name => ({name,schema:2,uid:crypto.randomUUID(),categories:{},log:[],current:cases[0].id,records:[],drafts:{},done:{}});
const hasContent = d => d && (d.seq.length || d.dim || d.observation || d.category || d.memo || d.editId || d.event);
const forSession = id => person.records.filter(r => r.sid === id);
const pad = n => String(n).padStart(2,'0');
const tag = m => m.role + pad(m.seq);
const messagesFor = r => byId.get(r.sid).messages.filter(m => m.role==='S' && r.seq.includes(m.seq));
const quote = r => messagesFor(r).map(m => tag(m)+' '+m.text).join('\n');
const unique = values => [...new Set(values)];
function clusters(records) {
  const map = new Map();
  for (const r of records) {
    const k = JSON.stringify([r.dim,r.category]);
    if (!map.has(k)) map.set(k,{dim:r.dim,category:r.category,rows:[]});
    map.get(k).rows.push(r);
  }
  return [...map.values()].sort((a,b) => dimensions.indexOf(a.dim)-dimensions.indexOf(b.dim) ||
    b.rows.length-a.rows.length || a.category.localeCompare(b.category,'zh'));
}
function checkProfile(p) {
  const check = ok => { if (!ok) throw Error('数据不完整或会话不匹配'); };
  const string = v => typeof v === 'string';
  const object = v => v && typeof v === 'object' && !Array.isArray(v);
  check(string(p.name) && p.name.trim() && byId.has(p.current) && Array.isArray(p.records) &&
    object(p.drafts) && object(p.done));
  migrateProfile(p);
  check(string(p.uid) && p.uid && object(p.categories) && Object.values(p.categories).every(string)
    && Array.isArray(p.log) && p.log.every(l=>object(l) && byId.has(l.sid) && string(l.kind) && string(l.id)));
  const ids = new Map();
  function validate(r,sid,partial) {
    check(byId.has(sid) && Array.isArray(r.seq) && r.seq.every((n,i) =>
      Number.isInteger(n) && (i === 0 || r.seq[i-1]<n) && studentSeq(sid,n)));
    check([r.observation,r.category,r.memo].every(string) &&
      (dimensions.includes(r.dim) || isPending(r) || (partial && r.dim==='')));
    check(!r.event || string(r.event));
    check(!r.prior || (studentSeq(sid,r.prior) && r.dim==='反馈'));
    check(!r.after || (studentSeq(sid,r.after) && r.dim==='反馈' && r.stage==='后续表现'));
    if (partial) check(!r.editId || ids.get(r.editId)===sid);
    else {
      check(string(r.event) && r.event && string(r.categoryId) && (r.dim!=='反馈' || validFeedback(byId.get(sid),r)));
      check((r.seq.length || r.dim==='旧版待核') && r.observation.trim() && string(r.id) && r.id && !ids.has(r.id) &&
        string(r.created) && string(r.updated));
      ids.set(r.id,sid);
    }
  }
  p.records.forEach(r => validate(r,r.sid,false));
  Object.entries(p.drafts).forEach(([sid,d]) => validate(d,sid,true));
  Object.entries(p.done).forEach(([id,t]) => check(byId.has(id) && string(t) && !p.drafts[id] &&
    !p.records.some(r=>r.sid===id && isPending(r))));
  return p;
}
let db = {active:0,people:[newProfile('A')]};
let previous = null, locked = false;
try {
  previous = localStorage.getItem(key);
  const source=previous ?? localStorage.getItem(legacyKey);
  if (source !== null) {
    const data = JSON.parse(source);
    data.people.forEach(checkProfile);
    if (!Number.isInteger(data.active) || !data.people[data.active]) throw Error();
    db = data;
  }
} catch { locked = true; }
let person = db.people[db.active], current = byId.get(person.current);
let draft = person.drafts[current.id] || emptyDraft();
function storageState(text,warning=false) {
  const statusEl = document.getElementById('storage');
  statusEl.textContent = text;
  statusEl.classList.toggle('warning',warning);
}
function persist() {
  if (locked) return storageState('未写入本地，请导出备份',true);
  try {
    // Do not overwrite a newer copy opened in a different tab.
    if (localStorage.getItem(key)!==previous) {
      locked=true;
      storageState('其他窗口已修改，请备份后刷新',true);
      return;
    }
    const data = JSON.stringify(db);
    localStorage.setItem(key,data);
    previous = data;
    storageState('已存本地');
  } catch { storageState('本地保存失败，请导出备份',true); }
}
function updateDraft() {
  if (hasContent(draft)) {
    person.drafts[current.id]=draft;
    if (person.done[current.id]) { delete person.done[current.id]; progress(); }
  }
  else delete person.drafts[current.id];
  persist();
}
window.addEventListener('storage',e=>{
  if (e.key===key || e.key===null) {
    locked=true;
    storageState('其他窗口已修改，请备份后刷新',true);
  }
});
