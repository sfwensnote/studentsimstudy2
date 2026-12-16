# Development 60 归纳工作台

[打开工作台](https://sfwensnote.github.io/studentsimstudy2/)

研究者从 60 段师生对话中选择证据，按数学问题解决、元认知和求助、学习投入、话语与互动、反馈五个维度记录观察。候选类别由研究者命名。每条记录对应一个维度，可复用证据。跨案例比较支持回看上下文、改名和合并同维度类别。改名前建议先做 JSON 备份。

## 数据与进度

- 只含 Development 初选的 40 段单题样本和 10 对同题不同教师样本。会话以 InterventionId 标识，消息号按会话内原始顺序，T 为教师，S 为学生。中文标题与数学排版用于辅助阅读。前期展示标记仅标明 8 段材料曾被展示。
- 在右上角选择或新建研究者代号。每段会话保留一份草稿。手动标记完成与有无记录相互独立。
- 研究者空间共用浏览器本地存储，不提供身份验证或云端同步。请避免同时打开多个编辑窗口。若出现写入警告，请立即导出 JSON。备份恢复为新空间，同名时自动加后缀。
- CSV 使用 UTF-8 BOM，分别导出逐条证据、类别汇总和 60 段进度。时间采用 UTC。为降低表格软件将文本解释成公式的风险，特殊起始字符前加单引号。JSON 保留原始输入和消息引用，恢复依赖当前数据版本。导出文件请自行保管，不要提交到公开仓库。

## 来源与许可

材料节选和整理自 Matthew Zent、Digory Smith、Simon Woodhead 的 [Eedi Question-Anchored Tutoring Dialogues 2k](https://huggingface.co/datasets/Eedi/Question-Anchored-Tutoring-Dialogues-2k)。本项目选取部分会话，增加分组、标题和展示格式，数据及其改编沿用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)，仅供非商业使用。
