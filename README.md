# @local/dsh-teacher（老师环节 · 先生）v0.7

给小说学习配一位严格的先生：**备课 → 讲课 → 留作业 → 学生做 → 先过 toxic_review → 先生独立批改 → 写回 16_老师 → 下一课**。

- 常驻规矩（system prompt section）：先读 `16_老师/`，作业先毒舌自评，先生由独立 `subagent`（name=teacher）担任，引真实原文/榜单证据，不假装不编造。
- 工具 `teacher_desk`：`status` 看当前课程/作业/评分；`record` 记备课/讲课/作业/批改/补课（kind, note, score, next）；`plan` 开下一课；`report` 看最近记录与分数趋势；`editor` 给出编辑审稿五道门（五秒/三问/专业/连续/类型）并记台账；`learn` 记老师/编辑同步学习（kind=老师/编辑/师生编辑，note=读了什么/未读什么/要改哪条）。
- 工具 `prompt_optimize`：把一句大白话想法拆成可执行提示词（角色/目标/上下文/约束/步骤/输出/验收/追问），本地规则，不调用外部模型。
- 状态/日志：`<teacherDir>/teacher-state.json`、`teacher-log.jsonl`。
- 与 `dsh-autostudy`（轮次/提醒）、`dsh-toxic-editor`（毒舌评分）三件套搭配。
- 常驻规矩第7条：**老师和编辑也要一起学习**；学生学新方法后，先生/编辑至少各补一课/一轮，用 `teacher_desk action=learn` 记同步学习，不能只让学生学。
- 常驻规矩第8条：**结构备课**——讲卷纲/大纲时读 M789–M800 主线强弱、唯一主线、大钩子持续、换钩铺垫、关口有进无出；不拿强/弱主线模板硬套《回潮渡》。

详见 `docs/DETAIL.md`。目前只有同款模型可用——"先生更懂"不靠嘴说，靠证据与要求。
