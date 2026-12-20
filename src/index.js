/**
 * dsh-teacher — the "先生" (teacher) loop for novel study, v0.1.
 *
 * 1. A standing system-prompt section tells the agent: before study/creative
 *    work, consult 16_老师 (lesson plan, profile, never-forget rules); have the
 *    independent `teacher` subagent prepare/teach/grade with real evidence;
 *    never fake what the teacher read or said.
 * 2. Tool `teacher_desk`: status / record — keeps the loop log in
 *    <teacherDir>/teacher-state.json and teacher-log.jsonl.
 *
 * Pairs with dsh-autostudy (rounds) and dsh-toxic-editor (harsh self review).
 */
import { readFileSync, writeFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

export const name = 'dsh-teacher';
export const inject = ['tools', 'systemPrompt'];

const DEFAULTS = { enabled: true, teacherDir: 'E:\\快点阅读\\知识库\\16_老师' };

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function apply(ctx, rawConfig = {}) {
  const cfg = { ...DEFAULTS, ...(rawConfig || {}) };
  const dir = String(cfg.teacherDir || DEFAULTS.teacherDir);
  const stateFile = join(dir, 'teacher-state.json');
  const logFile = join(dir, 'teacher-log.jsonl');

  function ensure() { try { mkdirSync(dir, { recursive: true }); } catch { /* ignore */ } }
  function readState() {
    ensure();
    let st = null;
    try { st = JSON.parse(readFileSync(stateFile, 'utf8')); } catch { /* first */ }
    if (!st || typeof st !== 'object') st = null;
    if (!st) st = { lesson: 1, title: '第01课 句子不能平、不能没有情绪、不能像AI', stage: '备课完成，等学生交作业', homework: '三句平句改写(≤30字,不用很/非常/仿佛) + 读一篇作家中心原文摘3条', homeworkStatus: '待交', lastScore: null, updated: today(), history: [] };
    if (!Array.isArray(st.history)) st.history = [];
    return st;
  }
  function writeState(st) { ensure(); try { writeFileSync(stateFile, JSON.stringify(st, null, 2), 'utf8'); } catch { /* ignore */ } }
  function log(e) { ensure(); try { appendFileSync(logFile, JSON.stringify({ at: new Date().toISOString(), ...e }) + '\n', 'utf8'); } catch { /* ignore */ } }

  const tool = {
    name: 'teacher_desk',
    description: '老师环节的记录台。action=status 看先生当前课程/作业/评分；action=record 记录一次老师/学生事件（kind=备课/讲课/作业/批改/补课；note 说明；score 可选；next 下一课）。与 toxic_review、autostudy 配合：作业先过 toxic_review 再交先生批改。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['status', 'record'], description: '操作' },
        kind: { type: 'string', description: 'record 时：备课/讲课/作业/批改/补课' },
        note: { type: 'string', description: 'record 时：发生了什么（一两句）' },
        score: { type: 'number', description: '批改分数（可选 0-100）' },
        next: { type: 'string', description: '下一课/下一步（可选）' },
      },
      required: ['action'],
      additionalProperties: false,
    },
    output: { schema: { type: 'object', additionalProperties: false, properties: { message: { type: 'string' } }, required: ['message'] }, render: (_a, v) => [{ type: 'text', text: v.message }] },
    async execute(args) {
      const st = readState();
      const a = args && args.action;
      if (a === 'record') {
        const kind = String(args.kind || '其他');
        const note = String(args.note || '');
        if (typeof args.score === 'number') st.lastScore = args.score;
        if (kind === '作业') st.homeworkStatus = '已交（待批）';
        if (kind === '批改') st.homeworkStatus = '已批改';
        if (typeof args.next === 'string' && args.next.trim()) { st.next = args.next.trim(); st.stage = '下一课：' + st.next.trim(); }
        st.updated = today();
        st.history.unshift({ at: new Date().toISOString(), kind, note });
        st.history = st.history.slice(0, 30);
        writeState(st);
        log({ ev: 'record', kind, note, score: typeof args.score === 'number' ? args.score : undefined, next: st.next || undefined });
        return { message: `已记在先生案头：〔${kind}〕${note}${typeof args.score === 'number' ? ' ｜ 分数 ' + args.score : ''}${st.next ? ' ｜ 下一课：' + st.next : ''}` };
      }
      return { message: `【先生案头】第 ${st.lesson} 课：${st.title}｜进度：${st.stage}｜作业：${st.homeworkStatus}｜上次分数：${st.lastScore === null ? '—' : st.lastScore}｜今日 ${today()}` };
    },
  };
  ctx.tools.register(tool);

  ctx.inject(['systemPrompt'], (pctx) => {
    pctx.systemPrompt.section({
      name: 'dsh-teacher',
      order: pctx.systemPrompt.getSectionOrder?.('TOOL_WEB_SEARCH'),
      text: () => {
        let st;
        try { st = readState(); } catch { st = null; }
        const head = st ? `【老师环节 · 先生】第 ${st.lesson} 课《${st.title}》｜${st.stage}｜作业：${st.homeworkStatus}｜上次分数：${st.lastScore === null ? '—' : st.lastScore}` : '【老师环节 · 先生】';
        return [
          head,
          '规矩（与 autostudy / toxic_review 配合）：',
          '1. 学习、拆书、扫榜、写设定之前，先读 `16_老师/`：课程表、学生档案与永不忘记的要求、本课备课。',
          '2. **先生是独立子代理**（DSH `subagent`，name=teacher）：由他备课、讲课、留作业、独立批改——不是学生自己换个口气演。老师必须引真书原文/榜单/拆书证据；没读过的就写没读过，不会就写不会。',
          '3. 闭环：先生备课 → 讲课 → 留作业 → 学生做作业 → 作业**先过 toxic_review** → 交先生批改（打分、引原句、给必须改）→ 写回 `16_老师/` → 开下一课。每步用 `teacher_desk`（action=record kind=备课/讲课/作业/批改/补课）记台账。',
          '4. 学生不许糊弄：老师留的作业当天做；被批"不行"就改，不许辩解；老师若只会说空话，也记下来。',
          '5. 老师当前只有同款模型可用（没有更强模型）——不许假装"先生更懂"；靠备课、原文证据、更严的要求与独立判断把它做实。',
          '6. 正文仍不写（用户令）；作业是句子练习/设定/拆解/读课，不是章回。',
        ].join('\n');
      },
    });
  });
  writeState(readState());
}
