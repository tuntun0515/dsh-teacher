# Changelog

## 0.9.0 — 2026-12-23
- 常驻规矩第10条：情绪铺垫（M835–M840/M896–M901 情绪四拍/紧张三法/代入认同；不套虐配角/打脸/糖虐）。
- 与 `dsh-toxic-editor 0.9.0` 的 `emotion_check` 工具配合。

## 0.8.0 — 2026-12-23
- 结构备课补充 M801–M807：上瘾四钩子（触发=欲望/行动=简单/奖励=运气/投入=财富）；不套系统/抽奖/城建种田。

## 0.7.0 — 2026-12-23
- 结构备课补充 M795–M800：关口要有进无出（主角有足够理由前进、读者认可他必须进入下一段）。

## 0.6.0 — 2026-12-23
- 常驻规矩新增第8条：结构备课（M789–M794 主线强弱/唯一主线/大钩子/换钩铺垫；不硬套模板）。
- 与 `dsh-toxic-editor 0.6.0` 的 `structure_review` 结构审稿工具配合。

## 0.5.0 — 2026-12-23
- `teacher_desk` 新增 `action=learn`：记录老师/编辑同步学习（kind=老师/编辑/师生编辑，note=读了什么/未读什么/要改哪条），返回规则怪谈五问与“记一笔≠已读原文”提醒。
- 常驻规矩新增第7条：老师和编辑也要一起学习，不能只让学生学。
- 配合 `dsh-toxic-editor 0.5.0` 的规则怪谈专项五问。

## 0.4.0 — 2026-12-22
- 新增 `prompt_optimize`：大白话→结构化提示词（本地规则，不调用外部模型），缺信息明确列出。

## 0.3.0 — 2026-12-22
- `teacher_desk` 新增 `action=editor`：返回编辑审稿五道门（五秒/三问/专业/连续/类型），写入台账。
- 基于真实编辑审稿/直播的“共同信号”，不是平台官方标准。

## 0.2.0 — 2026-12-22
- `teacher_desk` 新增 `plan`：开下一课，写 lesson/title/homework/next，自动把作业设为待交。
- 新增 `report`：最近8条记录、上次分数、历史均分、当前进度。
- `record` 的历史记录开始保存 score，报告可算均分。
- 不写正文；老师仍是独立子代理。

## 2026-12-22 — 维护记录
- 课程台账/总索引与第四轮记录对齐（M1–M235）；本次无代码变更。



## 0.1.0 — 2026-12-20
- Initial public source snapshot for the independent GitHub repository.
- Teacher desk: record lesson preparation/teaching/homework/grading/follow-up and expose status.
