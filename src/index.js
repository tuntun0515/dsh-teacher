/**
 * dsh-teacher — the "先生" (teacher) loop for novel study, v0.5.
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
    description: '老师环节的记录台。action=status 看当前课程/作业/评分；record 记一次事件（kind=备课/讲课/作业/批改/补课；note；score；next）；plan 开下一课（lesson/title/homework/next）；report 看最近记录与分数趋势；editor 给编辑审稿课的五道门（五秒/三问/专业/连续/类型）并记台账；learn 记老师/编辑同步学习（kind=老师/编辑/师生编辑，note=读了什么/未读什么/要改哪条）。与 toxic_review、autostudy 配合：作业先过 toxic_review 再交先生批改；不能只让学生学。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['status', 'record', 'plan', 'report', 'editor', 'learn'], description: '操作' },
        kind: { type: 'string', description: 'record 时：备课/讲课/作业/批改/补课' },
        note: { type: 'string', description: 'record 时：发生了什么（一两句）' },
        score: { type: 'number', description: '批改分数（可选 0-100）' },
        next: { type: 'string', description: '下一课/下一步（可选）' },
        lesson: { type: 'number', description: 'plan 时：第几课（可选；不填则当前+1）' },
        title: { type: 'string', description: 'plan 时：课程标题' },
        homework: { type: 'string', description: 'plan 时：作业说明' },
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
        st.history.unshift({ at: new Date().toISOString(), kind, note, score: typeof args.score === 'number' ? args.score : undefined });
        st.history = st.history.slice(0, 30);
        writeState(st);
        log({ ev: 'record', kind, note, score: typeof args.score === 'number' ? args.score : undefined, next: st.next || undefined });
        return { message: `已记在先生案头：〔${kind}〕${note}${typeof args.score === 'number' ? ' ｜ 分数 ' + args.score : ''}${st.next ? ' ｜ 下一课：' + st.next : ''}` };
      }
      if (a === 'plan') {
        const lesson = Number.isInteger(args.lesson) && args.lesson > 0 ? args.lesson : (Number(st.lesson) || 1) + 1;
        st.lesson = lesson;
        st.title = String(args.title || st.title || `第${String(lesson).padStart(2, '0')}课`);
        st.homework = String(args.homework || st.homework || '待先生留作业');
        st.homeworkStatus = '待交';
        st.stage = '备课完成，等学生交作业';
        st.lastScore = null;
        if (typeof args.next === 'string' && args.next.trim()) st.next = args.next.trim();
        st.updated = today();
        st.history.unshift({ at: new Date().toISOString(), kind: '备课', note: `开课：${st.title}｜作业：${st.homework}` });
        st.history = st.history.slice(0, 30);
        writeState(st);
        log({ ev: 'plan', lesson, title: st.title, homework: st.homework });
        return { message: `已开课：第 ${lesson} 课《${st.title}》｜作业：${st.homework}${st.next ? '｜下一课：' + st.next : ''}` };
      }
      if (a === 'learn') {
        const note = String(args.note || '').trim();
        if (!note) return { message: 'learn 需要 note：老师/编辑补学了什么、读了什么、未读什么、要改哪条标准。' };
        const who = String(args.kind || '师生编辑');
        st.history.unshift({ at: new Date().toISOString(), kind: '补学', note: `[${who}] ${note}` });
        st.history = st.history.slice(0, 30);
        st.updated = today();
        writeState(st);
        log({ ev: 'learn', who, note });
        return { message: [
          `已记在先生案头：〔同步学习 · ${who}〕${note}`,
          '【同步学习卡】记一笔≠已读原文：请写清读了什么、没读什么、未核什么、要改哪条标准。',
          '规则怪谈五问：规则代价/执行者；A/B烟雾弹；危机线→悬疑线同步；微惊悚不靠血浆；人物目标/弧线。',
          '老师、学生、编辑都要学；不能只让学生学。',
        ].join('\n') };
      }
      if (a === 'editor') {
        const note = String(args.note || '编辑审稿课');
        st.history.unshift({ at: new Date().toISOString(), kind: '备课', note: '编辑审稿课：' + note });
        st.history = st.history.slice(0, 30);
        st.updated = today();
        writeState(st);
        log({ ev: 'editor_brief', note });
        return {
          message: [
            '【先生·编辑审稿五道门】' + (note ? '｜' + note : ''),
            '1. 五秒门：书名/简介/第一屏，五秒能不能看出“谁、要什么、被什么拦”。',
            '2. 三问：他给了什么（身份/处境）／他想什么（目标）／接下来做什么（动作）。',
            '3. 专业门：职业/民俗/历史细节查过；错字会改意义；分类/格式别错。',
            '4. 连续门：每件东西上一段在哪、谁动过；人也算东西；痕不归因。',
            '5. 类型门：承诺什么给什么；规则怪谈不是鬼+红；平台选择先看市场。',
            '用法：一次只查最可能被杀的三条；不拿一个编辑当法条。',
          ].join('\n'),
        };
      }
      if (a === 'report') {
        const scored = st.history.filter(h => typeof h.score === 'number');
        const avg = scored.length ? (scored.reduce((s, h) => s + h.score, 0) / scored.length).toFixed(1) : '—';
        const recent = st.history.slice(0, 8).map(h => `- ${h.at.slice(0, 16).replace('T', ' ')}〔${h.kind}〕${h.note}${typeof h.score === 'number' ? '（' + h.score + '）' : ''}`).join('\n');
        return { message: `【先生案头·报告】第 ${st.lesson} 课《${st.title}》｜进度：${st.stage}｜作业：${st.homeworkStatus}｜上次：${st.lastScore === null ? '—' : st.lastScore}｜均分：${avg}\n最近记录：\n${recent || '（还没有记录）'}` };
      }
      return { message: `【先生案头】第 ${st.lesson} 课：${st.title}｜进度：${st.stage}｜作业：${st.homeworkStatus}｜上次分数：${st.lastScore === null ? '—' : st.lastScore}｜今日 ${today()}` };
    },
  };
  ctx.tools.register(tool);

  const promptTool = {
    name: 'prompt_optimize',
    description: '把一句大白话想法拆成可执行提示词（本地规则，不调用外部模型）：角色/目标/上下文/约束/步骤/输出格式/验收/追问。不是“保证更强”的魔法，缺信息会明确列出要补的输入。',
    parameters: {
      type: 'object',
      properties: {
        idea: { type: 'string', description: '原始想法/大白话' },
        mode: { type: 'string', enum: ['writing', 'coding', 'research', 'learning'], description: '任务类型（默认 writing）' },
        audience: { type: 'string', description: '给谁看/谁用（可选）' },
      },
      required: ['idea'],
      additionalProperties: false,
    },
    output: { schema: { type: 'object', additionalProperties: false, properties: { message: { type: 'string' } }, required: ['message'] }, render: (_a, v) => [{ type: 'text', text: v.message }] },
    async execute(args) {
      const idea = String(args?.idea || '').trim();
      const mode = String(args?.mode || 'writing');
      const audience = String(args?.audience || '').trim();
      if (!idea) return { message: 'idea 不能为空：先给一句大白话。' };
      const modeLine = { writing: '写作/改稿', coding: '代码/工程', research: '调研/查证', learning: '学习/拆解' }[mode] || '写作/改稿';
      return { message: [
        `【提示词优化 · ${modeLine}】`,
        `原始想法：${idea}`,
        '',
        '## 1. 角色',
        `你是一个严格的${modeLine}助手${audience ? '，服务对象：' + audience : ''}；先确认目标，不迎合。`,
        '## 2. 目标',
        `把“${idea}”变成可验收的产出；写清“完成”的标准，不只写“做好”。`,
        '## 3. 上下文/输入',
        '- 已有材料、范围、禁止项；没有的写“未提供”，不许编。',
        '## 4. 约束',
        '- 事实与推测分开；引用来源/时间；不确定就标未核。',
        '- 不写用户没授权的正文/代码；先给方案再执行。',
        '## 5. 步骤',
        '1) 复述目标与验收；2) 列缺口/风险；3) 给3个可选方案；4) 选一个执行；5) 自检。',
        '## 6. 输出格式',
        '- 先结论；再证据/步骤；最后“未核/办不了”。',
        '## 7. 验收',
        '- 目标可核对；来源可追；没有假进度；用户能直接拿去用。',
        '## 8. 还缺什么',
        '- 请补充：对象/范围/长度/平台/截止时间/不能碰的底线。',
      ].join('\n') };
    },
  };
  ctx.tools.register(promptTool);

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
          '7. **老师和编辑也要一起学习**：学生每学一批新方法，先生与编辑至少各补一课/一轮；用 `teacher_desk action=learn`（kind=老师/编辑/师生编辑，note=读了什么/未读什么/要改哪条）记同步学习，别只让学生学。老师/编辑的插件也随方法更新；不写正文、不删记忆。',
          '8. **结构备课**：讲卷纲/大纲/分镜时读 M789–M800——主线分强弱（强主线=二级结构/唯一主线/支线线性归主线；弱主线=单元剧/核心点串联/重人设；中间态存在）；大钩子=支线最终目标，可更新，但换钩前必须铺垫；主线可从人物侧（复仇→成长）或剧情侧（更大阴谋/爱恨）确立；**关口要有进无出**（主角有足够理由前进、读者认可他必须进入下一段）。不要拿强/弱主线模板、换地图、后宫、无敌文硬套《回潮渡》。',
          '9. **上瘾四钩子**：读 M801–M807——触发=读者自己的欲望（不是硬塞你认为对的）；行动=简单（门槛低/可重复）；奖励=运气/不确定的收获感（可预见就乏味）；投入=财富/沉没成本（装备/排名/称号/领地/小弟）。这是网文商业经验，不是文学定律；《回潮渡》不套系统/抽奖/城建种田，不写正文。',
          '10. **情绪铺垫**：讲情绪/期待/代入时读 M835–M840/M896–M901——情绪四拍（满足→打击→怀疑→心痛）；紧张三法（放缓时间/密闭空间/信息差）；代入感=读者想象成主角、认同感=认可主角行为（认同感更重要）；不套虐配角/打脸/糖虐；不写正文。',
          '11. **跨题材/短剧**：不只规则怪谈；短剧/漫剧可借 M961–M976（第一集快/前三集卖点、台词短直、动作代细表情、集尾卡点、脑洞有故事发动机）；但短剧80集/每3集验证/轻喜剧打脸/审核降敏改名是商业短剧经验，不套《回潮渡》；不写正文。',
          '12. **悬念/开篇/延宕/结局备课**：讲开篇、悬念、节奏、结局时，读已核读课：悬念五条件（人物危机/两种可能/势均力敌且必须有结果的冲突/人物引爱憎/读者知趋势）；期望式（读者知多→担心）与突发式（对读者保密→须情理之中）；张弛延宕要蓄势不灌水（抓泥鳅/抖陀螺是反例）；发现/突转靠前文线索，不临时开挂；结尾是收口，除揭规则还要落人物选择/代价（马原结局十三式、如何加强书的情节、剧情开展讲解、掺水十六法、侦探守则、南派三叔访谈等）。以上是编辑提问不是硬KPI；规则怪谈可用也可不用悬置/循环/死亡；不写正文、不改稿、不代填旧P1。',
          '13. **大纲/开篇/短篇备课**：讲大纲、章纲、分集或开篇时，用已核的潇湘编辑音频课与小黑盒帖要点：大纲四要素（背景架构/故事主线/人物设定/主要内容）；总纲/卷纲/细纲/章纲四层分工（总纲=全书方向/核心看点/阶段/关键转折/大致结局；卷纲=一个阶段的起点/主矛盾/参与人物/高潮/结束变化；细纲=具体事件/信息/情绪；章纲=眼下5–10章事件+阅读效果）；主线是一条贯穿全文的线（谁要做什么→结局），细节/支线可添减但主线不轻被评论带跑；事件五问（当前状态/要解决什么/什么阻碍/采取什么行动/行动后新状态，后段承接前段变化）；章纲标阅读效果并查连续多章是否只在准备/解释/压抑；近细远粗（全书方向+当前阶段+接下来5–10章），不必先排到第1000章；三类约束（已确立事实/暂定重要节点改查连锁/自由创作空间）并尊重已发布正文；开篇用具体冲突/异常/选择/对手戏切入、背景别一次倒完；伏笔/悬念台账（埋→解→回收）；核心人物关系/目标先定、性格靠情节选择体现；短篇大纲=谁何时何地发生何事何影响；不把“前五章/前一万字/男主前3-5章必须出现/每三章小高潮/女主必须最先出现/惨死复仇”等女频旧平台硬律套《回潮渡》；讲大钢与线时引用原文/音频，不编造未读；不写正文、不改稿、不代填旧P1。',
          '14. **人物/角色备课**：讲人设或人物分析时读已核方法：角色卡（表征性格vs内在性格、显性愿景vs潜意识愿景、社会背景决定语言行为、口癖/禁忌，不用“坏蛋阴谋得逞露真面目”最拙劣法）；善水（正经主性格+搞笑次性格、无伤大雅缺点别过界）、静官/官途（人物辨识度/缺点/出场记忆点，但粗口性别物化不取）、人物形象写作技巧（1）音频（行事/说话/做事胜于外貌眼神标签、每次出场爆点、善恶矛盾统一有底线、换场景带旧人/旧物桥；强制爱/血腥/女配工具不取）；南派三叔访谈4（强援退场逼主角独立成长，但不把强队友写弱）。不擅长/不取女频“女主绝色女强/男主强毒美太监/男配不能比男主好/女配卖身工具/读者代入女主”；不写正文、不改稿、不代填旧P1；讲角色时引原文/音频，不编造未读。',
        '15. **情感线/关系伦理/旧言情毒点备课**：讲人物关系、感情线、结局或旧言情/强强/虐恋/女配复仇时，读12-24 B线全本读后（《凶手》《夺月》《绽放我的十八岁》《纹生》《安城旧事》；单本旧文经验，不是定律）：①同意、边界、可撤回——推打/辱骂/下药/强占/跟踪/说了“不行”仍继续不是深情（雪大哥、《纹生》）；②不把控制/暴力虐恋当糖：给钱/救命/深情不能抵消伤害；别靠病床/怀孕/婚礼一键无痛原谅（《绽放》母亲家暴、雪、《安城旧事》）；③女性/异类/配角非工具、反雌竞/红颜祸水（《纹生》丽妃/雪荆、《安城旧事》桃花/美子、《绽放》琴儿）；④自伤/自杀/守贞/自毁不是爱情筹码，“以死换和平/皇权赐死仁至义尽/冤案不翻”不是浪漫大义（《安城旧事》撞石/赐死/百花香解毒；《夺月》小玉割腕）；⑤不玛丽苏/人人爱/全能无代价（玲珑两年成神探高手/百毒不侵/高位男都护；《夺月》/《绽放》）；⑥情色/血腥/身体物化/猎奇不能替代动机（《纹生》裸林/剥皮；《诡异入侵》活剖只作重口边界）；⑦不强行HE/无痛原谅；⑧不浪漫化未成年/师生/医患/表叔侄等年龄亲缘权力不对等（《安城旧事》表叔侄婚配）。**不是道德审查/禁黑暗/反英雄/悲剧**：人物可以坏/复杂，关键看叙述有没有把伤害奖励成“深情/大义/唯一解”，要引原文/给改法；开放式/多版本真相要有公平线索、不能靠第一人称藏关键（《凶手》多版本/《夺月》藏小囡；《安城旧事》假死+续钩）；不写正文、不改稿、不代填旧P1。',
        ].join('\n');
      },
    });
  });
  writeState(readState());
}
