/**
 * Step 3.6 · 风险分级语义与「未分级」处置（owner 2026-11-27 裁定）
 *
 * ## 本文件要证明的唯一一件事
 *
 * 分级语义必须逐档落实，**且未分级不能漏到任何一档之外**：
 *
 * | 档位 | 期望处置 |
 * |---|---|
 * | `L0` / `L1` | 直接通过（不审批） |
 * | `L2` | 审批；**可**依设置免审批（`capabilityApprovalAllowlist`） |
 * | `L3` | **必定审批**，免审批名单不豁免 |
 * | 未分级 / 未知 / 非法值 | **必定审批**，免审批名单不豁免，且审计可区分 |
 *
 * ## 为什么这个文件必须存在（上一版是实测的 fail-open）
 *
 * 旧实现只有 `riskAtLeast(req.risk,'L2')` 一条判据，而 `RISK_ORDER[非规范值]` 是
 * `undefined`；JS 里 `undefined >= 0` 为 `false` ⇒ 未分级能力**直接通过**。实测：
 *
 * ```
 * risk=''        allowed=true  rule=allow:policy-passed
 * risk='unknown' allowed=true  rule=allow:policy-passed
 * risk='l2'      allowed=true  rule=allow:policy-passed   ← 小写漏写即绕过审批
 * ```
 *
 * 即「忘了填 risk」比「填了 L3」更自由 —— 缺陷方向与安全需求完全相反。
 * 这些用例是**回归锚点**：任何人把「未分级」改回放行，本文件立刻变红。
 *
 * ## 与 step32 的关系
 *
 * `step32-upstream-gate.test.js` 证明的是**闸门接线**（该拒的拒、该放的放、审计真落）。
 * 本文件证明的是**分级语义本身**，两层不重叠：闸门接线全对，分级语义错了依然会漏
 * （旧实现就是"接线全对 + 语义漏一档"）。
 *
 * 运行：node --test tests/unit/step36-risk-grading.test.js
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

const { CorePolicyEngine } = await import('../../packages/core/dist/policy/engine.js');
const {
  riskOrder,
  riskAtLeast,
  maxRisk,
  requiresApprovalByDefault,
  isCanonicalRiskLevel,
  RISK_LEVELS,
} = await import('@winvm/contracts');

const { evaluateUpstreamCall, gateUpstreamAndExecute } = await import(
  '../../packages/vm-service/dist/upstream-gate.js'
);
const { UNIFIED_CAPABILITIES } = await import('../../packages/vm-capabilities/dist/index.js');

/** 引擎裁决的简写：只关心 allowed / requiresApproval / matchedRule 三件。 */
function judge(engine, risk, extra = {}) {
  const v = engine.evaluate({
    capabilityId: 'test.subject',
    params: {},
    risk,
    approved: false,
    ...extra,
  });
  return { allowed: v.allowed, approval: v.requiresApproval, rule: v.matchedRule };
}

const freshEngine = (opts) => new CorePolicyEngine({ surface: 'browser', ...opts });

/* ==================== ① 契约层：风险比较收敛点 ==================== */

describe('Step 3.6 · 契约层：未分级在比较中按最高风险处理', () => {
  test('★ 规范值比较结果不变（回归锚点，证明改动没有顺手改坏正常路径）', () => {
    assert.equal(riskOrder('L0'), 0);
    assert.equal(riskOrder('L1'), 1);
    assert.equal(riskOrder('L2'), 2);
    assert.equal(riskOrder('L3'), 3);
    assert.equal(riskAtLeast('L3', 'L2'), true);
    assert.equal(riskAtLeast('L1', 'L2'), false);
    assert.equal(maxRisk('L1', 'L2'), 'L2');
  });

  test('★★ 非规范值 ⇒ riskOrder 返回 L3 序号（fail-closed 的单一收敛点）', () => {
    // 这些值此前全部返回 undefined ⇒ 任何 >= 比较都为 false ⇒ 被判为"低于 L2"。
    for (const bad of ['', '  ', 'unknown', 'l2', 'L4', 'L9', 'UNCLASSIFIED', 'null', null, undefined, 42, {}, []]) {
      assert.equal(
        riskOrder(bad),
        riskOrder('L3'),
        `riskOrder(${JSON.stringify(bad)}) 必须等于 L3 的序号 —— 否则该值会被当成低风险放行`,
      );
      assert.equal(
        riskAtLeast(bad, 'L2'),
        true,
        `riskAtLeast(${JSON.stringify(bad)}, 'L2') 必须为 true —— 这是未分级必审批的根判据`,
      );
      assert.equal(requiresApprovalByDefault(bad), true);
    }
  });

  test('★ isCanonicalRiskLevel 严格区分规范/非规范，且不抛异常', () => {
    for (const ok of RISK_LEVELS) assert.equal(isCanonicalRiskLevel(ok), true);
    // 大小写敏感是刻意的：`'l2'` 只可能来自外部 JSON 未校验，属该被发现的缺陷。
    for (const bad of ['l2', 'L0 ', ' L0', '', 'L4', 'unknown', null, undefined, 2, {}]) {
      assert.equal(isCanonicalRiskLevel(bad), false, `${JSON.stringify(bad)} 不应被认作规范值`);
    }
    // 关键：不抛异常。判定路径上一个坏值不该中断整次调用（拒绝服务也是失败）。
    assert.doesNotThrow(() => isCanonicalRiskLevel(Symbol('x')));
  });

  test('★ 原型链上的键名不得被误认为规范值（防 object-injection 型绕过）', () => {
    // 若实现写成 `input in RISK_ORDER` 或读 RISK_ORDER[input] !== undefined，
    // `'constructor'` / `'toString'` 这类原型键会被判为"存在"。
    for (const k of ['constructor', 'toString', 'hasOwnProperty', '__proto__', 'valueOf']) {
      assert.equal(
        isCanonicalRiskLevel(k),
        false,
        `${k} 是原型链上的键，不是风险等级 —— 若被判为规范值，` +
          `riskOrder('constructor') 会拿到 NaN 并让所有比较失效`,
      );
      assert.equal(riskAtLeast(k, 'L2'), true, `${k} 必须落到未分级（按 L3）`);
    }
  });
});

/* ==================== ② 引擎：逐档语义 ==================== */

describe('Step 3.6 · 引擎：L0/L1 通过、L2/L3 及未分级必审批', () => {
  test('★ L0 / L1 直接通过（证明新档没有把低风险也拉进审批）', () => {
    const e = freshEngine();
    for (const r of ['L0', 'L1']) {
      const v = judge(e, r);
      assert.equal(v.allowed, true, `${r} 必须通过 —— 否则每次只读操作都要人点一遍`);
      assert.equal(v.approval, false);
    }
  });

  test('★ L2 / L3 进审批，且 L2 与 L3 的归因可区分于未分级', () => {
    const e = freshEngine();
    for (const r of ['L2', 'L3']) {
      const v = judge(e, r);
      assert.equal(v.allowed, false);
      assert.equal(v.approval, true);
      assert.equal(v.rule, 'approval-required', `${r} 应归因为常规审批，而不是未分级`);
    }
  });

  test('★★ 未分级必审批，且归因是专用哨兵值（不是 approval-required）', () => {
    const e = freshEngine();
    for (const bad of ['', 'unknown', 'l2', 'L4', 'UNCLASSIFIED', null, undefined, 42]) {
      const v = judge(e, bad);
      assert.equal(v.allowed, false, `risk=${JSON.stringify(bad)} 绝不能被放行（此前是 fail-open）`);
      assert.equal(v.approval, true, `risk=${JSON.stringify(bad)} 必须走审批`);
      assert.equal(
        v.rule,
        'approval-required:unclassified-risk',
        '未分级必须用专用 matchedRule：普通 approval-required 说明"设计上就该审批"，'
        + '而这里是"压根没分级"，后者是实现缺陷、必须能在链上单独筛出',
      );
    }
  });

  test('★ 未分级的错误信息要带上"收到了什么"，否则运维无从修起', () => {
    const e = freshEngine();
    const v = e.evaluate({ capabilityId: 'x.y', params: {}, risk: 'l2', approved: false });
    const msg = v.error?.message ?? '';
    assert.match(msg, /未能识别/, 'error message 必须点明是"无法识别风险等级"');
    assert.match(msg, /l2/, '必须回显收到的值（此处是小写 l2）—— 否则运维不知道哪里写错了');
    assert.match(msg, /L0/, '必须给出可选值范围');
  });

  test('★★ 已审批（approved=true）时未分级直接通过 —— 审批通道必须真的能走通', () => {
    // 这是「不要直接拒绝，走审批」的**另一半**：若 approved 后依旧拦，那"审批通道"
    // 就是个空壳，宿主会陷入与 P0-1 同构的死循环（批了也不让过）。
    const e = freshEngine();
    for (const bad of ['', 'unknown', 'L4']) {
      const v = judge(e, bad, { approved: true });
      assert.equal(v.allowed, true, `risk=${JSON.stringify(bad)} 在已批准后必须放行`);
      assert.equal(v.approval, false);
    }
  });

  test('★★ 免审批名单可放 L2，但**不得**放 L3 / 未分级', () => {
    const e = freshEngine({ config: { capabilityApprovalAllowlist: ['test.*'] } });

    const l2 = judge(e, 'L2');
    assert.equal(l2.allowed, true, 'L2 是名单的设计目标档位，应当可免批');
    assert.equal(l2.rule, 'allow:capability-allowlist');

    for (const r of ['L3', '', 'unknown']) {
      const v = judge(e, r);
      assert.equal(
        v.allowed,
        false,
        `risk=${JSON.stringify(r)} 不得被免审批名单豁免 —— `
        + '否则一份写宽的名单（如 browser.*）就能把最高风险静默放行',
      );
    }
  });

  test('★ 强制审批名单能把 L0/L1 拉进审批，且**优先于**未分级归因', () => {
    // 位置顺序的可观测后果：6b 在 6b-2 之前 ⇒ 名单命中的 L0 归因为 capability-denylist。
    const e = freshEngine({ config: { capabilityApprovalDenylist: ['test.*'] } });
    const v = judge(e, 'L0');
    assert.equal(v.allowed, false);
    assert.equal(v.approval, true);
    assert.match(v.rule, /capability-denylist/, '名单命中应优先归因为名单，便于验证名单是否真的生效');
  });

  test('★ 黑名单压白名单：两边同时命中 ⇒ 走审批（不是走免批）', () => {
    const e = freshEngine({
      config: {
        capabilityApprovalDenylist: ['test.subject'],
        capabilityApprovalAllowlist: ['test.*'],
      },
    });
    const v = judge(e, 'L2');
    assert.equal(v.allowed, false, '黑名单必须压过白名单 —— 否则通配白名单能静默豁免点名黑名单');
    assert.match(v.rule, /capability-denylist/);
  });
});

/* ==================== ③ 上游闸门：未登记 ⇒ 审批，非拒绝 ==================== */

describe('Step 3.6 · 上游闸门：未登记工具走审批通道', () => {
  const idx = new Map();
  for (const e of UNIFIED_CAPABILITIES) {
    if (e.surface === 'browser') idx.set(e.tool ?? e.id, e);
  }
  const deps = () => ({
    engine: new CorePolicyEngine({ surface: 'browser' }),
    lookupEntry: (s, t) => (s === 'browser' ? idx.get(t) : undefined),
    mode: 'on',
  });

  test('★★ 未登记工具 ⇒ DELEGATION_REQUIRED（不是 UNKNOWN_UPSTREAM_TOOL 硬拒）', () => {
    const v = evaluateUpstreamCall(deps(), {
      surface: 'browser',
      toolName: 'agent_browser_tool_never_registered',
      args: {},
      ctx: { traceId: 't-unreg' },
    });
    assert.equal(v.kind, 'deny', '未登记工具**依然不执行** —— 走审批不等于放行');
    assert.equal(
      v.code,
      'DELEGATION_REQUIRED',
      'owner 2026-11-27：未知/未分级走审批通道。硬拒会让"表里少一行"变成"工具永久不可用"',
    );
    assert.equal(v.entry.risk, 'L3', '未登记必须按最高档，免审批名单才不能豁免它');
    assert.equal(v.synthetic, true);
    assert.match(v.entry.id, /^browser\.unregistered\./, '合成 id 形态必须是 面.unregistered.工具名');
    assert.match(v.rule, /not-in-unified-table/, '归因要保留"未登记"，便于和已登记审批区分');
  });

  test('★★ 未登记调用**绝不执行**，且落 denied 审计（安全底线没有被放宽）', async () => {
    const executed = [];
    const audits = [];
    const res = await gateUpstreamAndExecute(
      {
        ...deps(),
        audit: { append: async (r) => (audits.push(r), {}) },
        execute: async (toolName) => (executed.push(toolName), { isError: false }),
        newId: (p) => `${p}_1`,
        logger: { debug() {}, info() {}, warn() {}, error() {} },
      },
      { surface: 'browser', toolName: 'agent_browser_tool_never_registered', args: {}, ctx: { traceId: 't-x' } },
    );
    await new Promise((r) => setImmediate(r));

    assert.equal(executed.length, 0, '走审批**不等于**直接执行 —— 这里必须零执行');
    assert.equal(res.isError, true);
    assert.equal(res.structuredContent.error.code, 'DELEGATION_REQUIRED');
    assert.equal(
      res.structuredContent.unregistered,
      true,
      '信封必须带 unregistered 字段：宿主/运维要能**按字段**判断"表里没这个工具"，'
      + '而不是去解析 id 字符串（字符串约定一改名，这个显形位就静默失效）',
    );
    assert.deepEqual(res.structuredContent.guidance, {
      via: 'a2a.delegate',
      reason: 'upstream-no-replay',
    });

    const denied = audits.filter((a) => a.ext?.upstreamDecision === 'denied');
    assert.equal(denied.length, 1, '未登记调用必须落 denied 审计 —— 它是"白名单与表不同步"的唯一显形位');
    assert.equal(denied[0].risk, 'L3');
    assert.match(denied[0].capabilityId, /unregistered/);
    assert.equal(denied[0].ext.upstreamTool, 'agent_browser_tool_never_registered');
  });

  test('★ 未登记的文案必须说"未登记"，不能套用"能力 X 须经审批"', () => {
    // 套用通用文案会让人以为 `browser.unregistered.xxx` 是个已登记的真实能力，
    // 于是去表里找它、找不到、再怀疑表坏了 —— 这次拦截的排查价值就没了。
    const v = evaluateUpstreamCall(deps(), {
      surface: 'browser',
      toolName: 'agent_browser_tool_never_registered',
      args: {},
      ctx: { traceId: 't-msg' },
    });
    assert.match(
      v.message,
      /不在.*表内|未在.*登记/,
      '文案必须点明"未登记/不在表内"（两种措辞都算，但不许只写"能力 X 须经审批"）',
    );
    assert.doesNotMatch(
      v.message,
      /^能力 [\w.]+（风险 L\d）/,
      '不得套用已登记能力的通用文案模板 —— 那会让读者以为这是个已登记的真实能力',
    );
    assert.match(v.message, /未分级|无法按风险分级/, '文案必须说明它为何要审批：因为没有风险标注');
    assert.match(v.message, /a2a\.delegate/, '必须给出可执行的下一步，否则宿主只会反复重试（P0-1 同类病灶）');
  });

  test('★ 三向判别：L0 放行 / L2 审批 / 未登记审批，三者互不串味', () => {
    const d = deps();
    const of = (toolName) =>
      evaluateUpstreamCall(d, { surface: 'browser', toolName, args: {}, ctx: { traceId: 't' } });

    const low = of('agent_browser_get_title');
    assert.equal(low.kind, 'execute', '低风险已登记工具必须真放行 —— 证明闸不是"一律拒"');

    const mid = of('agent_browser_eval');
    assert.equal(mid.kind, 'deny');
    assert.equal(mid.code, 'DELEGATION_REQUIRED');
    assert.equal(mid.entry.risk, 'L2', '已登记 L2 的 risk 必须如实反映，不能和未登记混为一谈');
    assert.doesNotMatch(mid.entry.id, /unregistered/);

    const unk = of('agent_browser_tool_never_registered');
    assert.equal(unk.kind, 'deny');
    assert.equal(unk.code, 'DELEGATION_REQUIRED');
    assert.equal(unk.entry.risk, 'L3');
    assert.match(unk.entry.id, /unregistered/);

    // 三者的 rule 必须两两不同，否则链上无法回答"这次为什么被拦"。
    const rules = new Set([low.rule, mid.rule, unk.rule]);
    assert.equal(rules.size, 3, '三种情形的 matchedRule 必须互不相同');
  });

  test('★ 未登记工具不因"名字看起来像 vm 能力"而被当成本面能力放行', () => {
    const v = evaluateUpstreamCall(deps(), {
      surface: 'browser',
      toolName: 'storage_file_delete',
      args: { path: 'D:\\Data\\x.txt' },
      ctx: { traceId: 't-cross' },
    });
    assert.equal(v.kind, 'deny');
    assert.equal(v.code, 'DELEGATION_REQUIRED');
    assert.match(v.entry.id, /unregistered/);
  });
});

/* ==================== ④ 统一表健全性（防"新能力漏标 risk"） ==================== */

describe('Step 3.6 · 统一表健全性：112 条全部已分级', () => {
  test('★★ 统一表不得出现未分级条目（否则它只能靠 6b-2 兜到审批，属实现缺陷）', () => {
    const bad = UNIFIED_CAPABILITIES.filter((e) => !isCanonicalRiskLevel(e.risk));
    assert.deepEqual(
      bad.map((e) => `${e.surface}:${e.id}=${JSON.stringify(e.risk)}`),
      [],
      '统一表存在未分级条目。6b-2 会把它们兜进审批（不会放行），但那是兜底不是设计 —— '
      + '请给这些条目补上正确的 risk。',
    );
  });

  test('★ 上游两面的条目必须带 tool 名（否则 lookupEntry 永远查不到 ⇒ 全部落到未登记）', () => {
    const upstream = UNIFIED_CAPABILITIES.filter((e) => e.surface !== 'vm');
    assert.ok(upstream.length > 0, '上游面应有条目');
    const noTool = upstream.filter((e) => !e.tool);
    assert.deepEqual(
      noTool.map((e) => e.id),
      [],
      '上游条目缺 tool 名会让 makeIndex/lookupEntry 建不出索引键 ⇒ 每一次调用都被判未登记',
    );
  });
});