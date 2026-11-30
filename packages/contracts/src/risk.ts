/**
 * 风险分级模型（NFR-504）
 *
 * L0 只读       —— 不改变系统状态
 * L1 可回滚写   —— 状态改变但可撤销
 * L2 破坏性     —— 不可逆或影响面大，需人工审批
 * L3 关键/高危  —— 可能导致系统不可用或数据全损，需审批 + 二次确认 + dry-run 前置
 *
 * ## 分级语义（owner 2026-11-27 裁定，**这是本文件唯一的权威表述**）
 *
 * | 档位 | 处置 |
 * |---|---|
 * | `L0` / `L1` | **直接通过**（不审批） |
 * | `L2` | 审批通道；**可**依配置免审批（`capabilityApprovalAllowlist`） |
 * | `L3` | **必定审批**，免审批名单不豁免 |
 * | **未分级 / 未知 / 非法值** | **必定审批**（与 `L3` 同档，见下） |
 *
 * ## 为什么「未分级」必须按最高风险处理（而不是拒绝、也不是放行）
 *
 * 旧实现是 `RISK_ORDER[a] >= RISK_ORDER[b]`，而 `RISK_ORDER[未知值]` 是 `undefined`；
 * 任何 `undefined >= 0` 都是 `false` ⇒ **未分级的能力被判为低于 L2，直接放行**。
 * 实测（2026-11-27，`riskAtLeast('','L2') === false`）：
 *
 * ```
 * risk=''        allowed=true   rule=allow:policy-passed   ← fail-open
 * risk='unknown'  allowed=true   rule=allow:policy-passed   ← fail-open
 * risk='l2'       allowed=true   rule=allow:policy-passed   ← fail-open（小写漏写）
 * ```
 *
 * 即「没能给它分级」这件事本身，会让它**绕过整道审批闸**。这是本仓最不该出现的形态：
 * 一处漏写 risk 的能力反而比写对 `L3` 的能力更自由。
 *
 * 处置方向的选择依据（三选一）：
 * - **拒绝**不行：分级漏写是**实现方的缺陷**，不是调用方的过错。硬拒会让「表里少标一个字段」
 *   直接变成功能不可用，而运维看不到任何「请审批」的可行动指引（upstream-gate 文件头
 *   已把这类「把永远不通的路包装成指引」列为 P0-1 同类病灶）。
 * - **放行**不行：那是 fail-open，正是本节要修的缺陷。
 * - **按最高风险审批** ⇒ 采用：既不放过（人一定看到），也不误杀（批准后照常执行）。
 *
 * 所以 `riskOrder` 对非规范输入返回 `RISK_ORDER.L3`。这样 `riskAtLeast` / `maxRisk` /
 * `requiresApprovalByDefault` / `shouldSuggestHostDisable` **全部**自动 fail-closed，
 * 无需每个调用点各写一遍防御 —— 判据只有一处，改一处即全仓生效。
 */

export type RiskLevel = 'L0' | 'L1' | 'L2' | 'L3';

export const RISK_LEVELS: readonly RiskLevel[] = ['L0', 'L1', 'L2', 'L3'] as const;

/** 风险序号，用于比较大小。数字越大风险越高。 */
const RISK_ORDER: Record<RiskLevel, number> = { L0: 0, L1: 1, L2: 2, L3: 3 };

/**
 * 输入是否为**规范**风险等级（大小写敏感、不 trim、不含未知扩展）。
 *
 * 与 `parseRiskLevel` 的区别：本函数**不抛异常**，只回答是/否。
 * 两者的分工是刻意的 —— `parseRiskLevel` 用于「读外部配置，读到非法值就该炸」的入口；
 * 本函数用于「判定路径上回答『这条能不能算已分级』」，那条路径不该因为一个坏值就抛错
 * 中断整次调用（拒绝服务也是一种失败）。
 *
 * ⚠ 刻意**大小写敏感**：`'l2'` 视为**未分级**，不是 `L2`。
 * 理由：`RiskLevel` 是全仓统一的字面量联合类型，运行期出现小写只可能来自
 * 「外部 JSON 手写 / 反序列化未校验」，属于需要修的数据缺陷。若在这里宽容地
 * `toUpperCase()` 认下，缺陷就被静默吸收、永远不会被发现了。
 * 代价（`'l2'` 会被要求审批一次）只是**更保守**，方向安全。
 */
export function isCanonicalRiskLevel(input: unknown): input is RiskLevel {
  return typeof input === 'string' && Object.hasOwn(RISK_ORDER, input);
}

/**
 * 风险序号。数字越大风险越高。
 *
 * ⚠ **非规范输入一律返回 `L3` 的序号**（fail-closed，见文件头「为什么」）。
 * 这使本函数成为全仓风险比较的**单一收敛点**：任何未分级值在后续所有比较中
 * 都表现得与最高风险一致。
 */
export function riskOrder(risk: RiskLevel): number {
  return isCanonicalRiskLevel(risk) ? RISK_ORDER[risk] : RISK_ORDER.L3;
}

/** a 的风险是否 >= b。任一侧未分级 ⇒ a 侧按 L3、b 侧按 L3 参与比较。 */
export function riskAtLeast(a: RiskLevel, b: RiskLevel): boolean {
  return riskOrder(a) >= riskOrder(b);
}

/**
 * 取两者中风险更高者。
 *
 * 未分级参与时结果按 L3 走；若 `a` 与 `b` 风险相等但其中一个是未分级值，
 * **返回 `a`**（`riskOrder` 相同时的既有取向），以免把非法值悄悄"洗白"成 `L3` ——
 * 调用方仍能拿到原值去报警或落审计。
 */
export function maxRisk(a: RiskLevel, b: RiskLevel): RiskLevel {
  return riskOrder(a) >= riskOrder(b) ? a : b;
}

/** 是否必须走人工审批闸（`L2`/`L3`/未分级 为 true） */
export function requiresApprovalByDefault(risk: RiskLevel): boolean {
  return riskAtLeast(risk, 'L2');
}

/** 是否在宿主侧建议静态禁用（`disabledTools`） */
export function shouldSuggestHostDisable(risk: RiskLevel): boolean {
  return riskAtLeast(risk, 'L2');
}

export class InvalidRiskLevelError extends Error {
  constructor(readonly input: string) {
    super(`Invalid risk level: ${input}. Expected one of ${RISK_LEVELS.join(', ')}`);
    this.name = 'InvalidRiskLevelError';
  }
}

export function parseRiskLevel(input: string): RiskLevel {
  const v = input.trim().toUpperCase() as RiskLevel;
  if (!RISK_LEVELS.includes(v)) throw new InvalidRiskLevelError(input);
  return v;
}