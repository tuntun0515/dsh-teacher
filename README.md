# @local/dsh-teacher（老师环节 · 先生）v0.1

给小说学习配一位严格的先生：**备课 → 讲课 → 留作业 → 学生做 → 先过 toxic_review → 先生独立批改 → 写回 16_老师 → 下一课**。

- 常驻规矩（system prompt section）：先读 `16_老师/`，作业先毒舌自评，先生由独立 `subagent`（name=teacher）担任，引真实原文/榜单证据，不假装不编造。
- 工具 `teacher_desk`：`action=status` 看当前课程/作业/评分；`action=record` 记备课/讲课/作业/批改/补课（kind, note, score, next）。
- 状态/日志：`<teacherDir>/teacher-state.json`、`teacher-log.jsonl`。
- 与 `dsh-autostudy`（轮次/提醒）、`dsh-toxic-editor`（毒舌评分）三件套搭配。

详见 `docs/DETAIL.md`。目前只有同款模型可用——"先生更懂"不靠嘴说，靠证据与要求。
