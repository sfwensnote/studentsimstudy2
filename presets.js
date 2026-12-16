'use strict';
// Keep IDs stable across wording revisions. Presets never create observations or evidence.
const behaviorPresets = {
  '数学问题解决': [
    ['M01','提取题目条件','指出已知数值、单位、限制或需要求出的量。'],
    ['M02','转换数学表示','把题意改写成算式、方程、比例或其他等价表示。'],
    ['M03','提出解题方法','说出打算使用的运算、公式或解题路径。'],
    ['M04','分解解题步骤','把原问题拆成可以分别求解的小问题。'],
    ['M05','计算中间结果','给出某一步的运算过程或结果。'],
    ['M06','直接给出答案','给出结果或选项，当前表达未说明依据。'],
    ['M07','解释解题依据','用条件、规律或数学性质说明为什么这样做。'],
    ['M08','逐项排除选项','用数学条件说明某个选项为何不成立。'],
    ['M09','验证计算结果','通过代入、逆运算或另一种算法检验结果。']
  ],
  '元认知和求助': [
    ['H01','表达不确定','明确说自己拿不准答案或做法，不能只凭问号判断。'],
    ['H02','表达把握','主动说明或回应自己对答案、方法的信心。'],
    ['H03','指出具体困惑','说明自己在哪个概念、符号或步骤上遇到困难。'],
    ['H04','发现自身错误','明确指出自己先前哪里出错，单纯换答案不足以判断。'],
    ['H05','回顾自己的做法','回顾尝试过的方法，并评价其是否有用。'],
    ['H06','笼统请求帮助','直接求助，尚未说出需要哪方面的帮助。'],
    ['H07','请求提示或下一步','请对方给线索、起点或下一步做法。'],
    ['H08','请求解释原因','要求说明某个概念、规则或步骤为什么成立。'],
    ['H09','请求核对答案','提交已有答案或方法，请对方判断是否正确。']
  ],
  '学习投入': [
    ['E11','最小外显参与·简短确认','用简短文字表示收到或同意，未进一步展开。'],
    ['E12','最小外显参与·理解声明','明确说自己懂了或明白了，尚未展示具体理解。'],
    ['E13','最小外显参与·非言语确认','用表情或符号表示确认，需结合上下文判断含义。'],
    ['E21','主动加工·信息复述','用自己的话重述题干或对话中已给出的信息。'],
    ['E22','主动加工·信息提取','从已有材料中选出当前解题所需的数值、条件或规则。'],
    ['E23','主动加工·已有信息核对','对照题干或先前发言，核实已有信息是否一致。'],
    ['E31','建构生成·提出假设','提出尚未给出的可能关系、规律或结果，留待检验。'],
    ['E32','建构生成·生成解释','用自己的推理说明一个现象或步骤为什么成立。'],
    ['E33','建构生成·提供依据','为自己的判断给出计算、事实或数学性质作为支持。'],
    ['E34','建构生成·比较联系','比较不同方法、概念或题外实例，指出相似、差异或联系。'],
    ['E35','建构生成·生成问题','从现有条件推导出新问题，例如改变条件后结果会怎样。'],
    ['E36','建构生成·反思检查','回顾自己的推理，检查是否合理并指出可能的问题。'],
    ['E41','交互共建·承接扩展','沿着对方提出的想法，增加新的推论、条件或例子。'],
    ['E42','交互共建·共同澄清','在来回交流中补充或修正说法，逐步明确双方所指。'],
    ['E43','交互共建·质疑协商','指出分歧并给出理由，结合对方的回应讨论或修正判断。'],
    ['E44','交互共建·共同推进解题','结合双方已提出的步骤，补出下一步或形成解题结论。'],
    ['E51','任务脱离与恢复·暂时离题','短暂转向无关内容，随后自行回到当前任务。'],
    ['E52','任务脱离与恢复·持续离题','跨多次发言持续讨论无关内容，期间有回应任务的机会。'],
    ['E53','任务脱离与恢复·经引导重新参与','离题后经引导，再次围绕当前任务作答、提问或尝试。']
  ],
  '话语与互动': [
    ['D01','简短应答','用简短话语承接上一轮，不据此判断理解程度。'],
    ['D02','主动补充信息','在已有发言基础上主动补充条件、细节或理由。'],
    ['D03','复述对方意思','用自己的话重述对方表达的内容。'],
    ['D04','澄清自己的表达','纠正笔误、补全省略内容或说明自己原本的意思。'],
    ['D05','询问对方所指','询问前文某个词、对象或指代具体指什么。'],
    ['D06','提出不同意见','明确表示与对方说法不同，指出分歧所在。'],
    ['D07','发起新的相关问题','主动开启与当前数学任务有关的新问题。'],
    ['D08','请求对方回应','重复呼叫或询问对方是否看到消息，要求接续交流。'],
    ['D09','表达感谢或告别','以致谢、道别等方式维持或结束互动。']
  ],
  '反馈': [
    ['F01','简短确认收到','针对反馈简短应答，尚未说明如何理解或使用。'],
    ['F02','表示已经理解','明确说自己明白了反馈内容，仅记录自述。'],
    ['F03','表示仍有困惑','说明收到反馈后仍不明白或出现了新的疑惑。'],
    ['F04','针对反馈追问','围绕刚才的反馈询问原因、含义或如何操作。'],
    ['F05','质疑反馈内容','对反馈中的判断或解释提出异议。'],
    ['F06','解释原有做法','回应反馈时说明自己原先的想法或错误来源。'],
    ['F07','修改先前答案','在反馈后更换或修正先前答案，不推断已掌握。'],
    ['F08','调整解题方法','根据反馈改变原来的策略、算式或计算步骤。'],
    ['F09','应用反馈继续解题','把反馈中的信息用于解决下一步或相关问题，注明任务是否变化。']
  ]
};

const previousEngagement=[
  '被动参与·简短确认','被动参与·依问作答','被动参与·按指示操作',
  '主动提问·澄清题意','主动提问·追问原因','主动提问·探问其他可能',
  '主动建构·自主解释','主动建构·提出不同解法','主动建构·联系题外实例'
].map((name,i)=>['E0'+(i+1),name]);

function presetInfo(r) {
  const item=behaviorPresets[r?.dim]?.find(p=>p[0]===r.preset) ||
    (r?.dim==='学习投入' && previousEngagement.find(p=>p[0]===r.preset));
  if (!item) return [!r?.category?.trim()?'':r.preset===undefined?'来源未知':'未点选预设','',''];
  return [item[1]===r.category.trim()?'点选预设':'点选后修改',item[0],item[1]];
}
function refreshPresetNote() {
  const [source,id,label]=presetInfo(draft);
  $('presetNote').textContent=id ? source+' · '+id+' '+label : '';
  $('presetNote').hidden=!id;
}
function drawPresets() {
  const items=behaviorPresets[draft.dim]||[];
  const panel=$('presets');
  panel.hidden=!items.length;
  panel.open=false;
  const grouped=draft.dim==='学习投入';
  const list=$('presetList');
  list.replaceChildren();
  list.scrollTop=0;
  const groups=new Map();
  for (const [id,name,hint] of items) {
    const [indicator,behavior]=name.split('·');
    if (grouped && !groups.has(indicator)) {
      const group=el('details','indicator');
      group.append(el('summary','',indicator));
      groups.set(indicator,group);
      list.append(group);
    }
    const b=action('',()=>{
      if (draft.category.trim() && draft.category.trim()!==name && !confirm('将当前候选类别替换为「'+name+'」？')) return;
      draft.category=name;
      draft.preset=id;
      $('category').value=name;
      panel.open=false;
      refreshPresetNote();
      updateDraft();
      $('category').focus();
    },'presetRow');
    b.append(el('strong','',grouped?behavior:name),el('small','',hint));
    (grouped?groups.get(indicator):list).append(b);
  }
  for (const group of groups.values()) {
    group.firstChild.append(el('small','',(group.children.length-1)+' 条'),icon('down'));
  }
  $('presetTitle').textContent=grouped?groups.size+' 个二级指标 · '+items.length+' 条行为':'常见行为参考 · '+items.length+' 条';
  refreshPresetNote();
}
