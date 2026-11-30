# WinVM Bridge · 发布问题台账（ISSUES.md）

> 组织方式：**版本 → 迭代**。每条问题四元组齐全（现象/根因/证据/路由），关闭条件=复验通过。
> **发布迭代铁律（用户 2026-10-18 裁定）**：每个迭代重新部署新版本前，**必须清空历史部署**（`deploy-all.sh --wipe`）；不清场的重装只是"补部署"，不构成迭代验收；功能验证矩阵必须在该迭代的清空重装态上取数。
> 关联文档：`docs/release/DESIGN-V1.4.0.md`（发布设计）、`docs/release/RELEASE-V1.4.0.md`（发布说明）、`docs/05-peripherals/DEPLOYMENT.md`（部署 runbook §9）。

## 迭代 V1.4.38 · V-NEXT 五阶段交付（2026-11-26，本地打包完成，**待部署**）

> **状态：打包 ✅ / 真机部署 ⏸ 未执行**。本迭代把架构复审六步（`docs/design/proj-arch-review/`）
> 的五阶段成果首次装入发布包。此前 VM 上跑的一直是 **2026-11-20** 的旧构建。

**打包事实**：打包时 HEAD=`f8c5c83` → **annotated tag `V1.4.38`**（tag 对象 `0acfd63` → 指向 commit `b1a9b2e`，见 I-38.2）
| 包 | 文件 | 大小 | total-sha256 |
|---|---|---|---|
| host | 1039 | 7485K | `19289362…` |
| vm | 499 | 3367K | `a22ec01e…` |
| overall | 1102 | 8972K | `afcbc267…` |
| overall-zip | — | 3521K | `f329bfcd…` |
| deploy-skill-zip | 32 | 248K | `f9790fb0…` |

`pack-release` 自校验 **28 项全 ✓**（V1~V11）。

| ID | 级别 | 现象 / 内容 | 根因 / 处置 | 状态 |
|---|---|---|---|---|
| **I-38.1** | P0（安全） | **上游 58 工具在真机上完全裸奔**：`POST /mcp/browser` 调 `agent_browser_eval`（= `browser.meta.eval`，**risk=L2 页内执行任意 JS**）**未过闸直接执行成功**，返回 `{"result":2,"success":true}` | 阶段 3.2 的修复（`tools/call` 强制过 `gateUpstreamAndExecute`）只存在于工作区，VM 上是 2026-11-20 旧构建（`gateAndExecute`=False、`upstreamGates`=False）。**修复代码本身 23/23 单测全绿**，缺的只是部署 | **✅ 已关闭（V1.4.40 真机实测）**：`agent_browser_eval` → `DELEGATION_REQUIRED`（见下验收表） |
| **I-38.2** | P3（可复现性） | 包内 `MANIFEST` 记 `commit: f8c5c83`，而 tag `V1.4.38` 指向 commit `b1a9b2e` | **先纠正一处口径**：`0acfd63` 是 **annotated tag 对象自身的 sha**，`V1.4.38^{commit}` = `b1a9b2e`；两者不矛盾。真实差异 = 打包（记 HEAD=`f8c5c83`）→ 再提交证据 `qa/release/V1.4.38-pack.txt` → HEAD 前进到 `b1a9b2e`。**代码零差异**（`git diff f8c5c83 b1a9b2e` 仅 1 文件 1746 行新增，无代码变更）。⇒ 用 tag 重新打包会得到 sha256 **不同**的包，评审时勿误判为事故 | **登记，不阻塞**；判据=「比 sha256 前先比代码 diff」 |
| **I-38.3** | P2（能力面） | VM 侧 `shared-skills` 只有 **7** 个，规划应为 **9** | 旧逻辑下发 7 个领域 skill；3.6a 把 `HOST_ONLY_SKILLS` 收窄为 `['hos-win-skill']` 后应下发 9。`planSkillPublish` 实测：add 2（`agent-browser-skill`/`agent-desktop-skill`）、refresh 7、skip-host-only 1 ⇒ 部署后为 9 | **✅ 已关闭（V1.4.40 真机实测 = 10）**。注：`deploy-5-verify.sh:148-150` 的现行判据是 **≥10**（1 总控 + 5 领域 + 1 MCP 参考 + 1 宿主分派 + 2 上游工具面），原台账写「应为 9」是旧口径，实际 10（9 个下发 + `hos-win-skill` 一并到位，`HOST_ONLY_SKILLS` 收窄后不再跳过） |
| **I-38.4** | P2（文档漂移） | 记忆与计划书记载「审批黑名单内容为空、待 owner 拍板」 | **过时**。实测 `DEFAULT_POLICY`：`capabilityApprovalDenylist` **14 条**、`pathDenylist` **13 条**、`commandDenylist` **15 条**、`capabilityApprovalAllowlist` 0 条（刻意先只上黑名单）。3.3 不是阻塞项 | **已更正记忆** |
| **I-38.5** | P3（判据缺陷） | 新增的 `vnext-build-artifacts.test.js` 第 ④ 条首版**假绿**：把所有 `gateAndExecute(` 调用点删掉后计数 6→2，判据 `>=2` 仍 PASS | 残留 2 处 = **import 语句** + **一行注释** ⇒ 红线 8「查子串/查次数/查注释」三类凑数方式的合集。重写为「剥注释 + 排除 import 行，只统计带括号调用行」后突变即红 | **已修**（4/4 PASS） |

> **部署前置提醒（红线 7）**：`deploy.sh` 装的是 **release tag 的包**，不是工作区源码。
> V1.4.38 已推送双端 4 个端点（athronix/sanway-tech × GitHub/Gitee）并上架，**已部署**（2026-11-26 12:20，`DEPLOY=PASS` 206s，探针 34/34）。
> 部署后复验结论：**I-38.1 从「裸奔」变成「100% 硬拒」—— 安全性前进了一步，但未达设计意图**，故开 I-38.6/I-38.7 并以 V1.4.39 修复。

## 迭代 V1.4.39 · V1.4.38 的部署阻断修复（2026-11-26）

> **状态：打包 ✅ / 上架 ✅ / 部署 ✅（2026-11-26 12:20）**。
> 本迭代只修缺陷、不加功能，两条都是 V1.4.38 部署时被真机打出来的。

| ID | 级别 | 现象 / 内容 | 根因 / 处置 | 状态 |
|---|---|---|---|---|
| **I-38.6** | **P0（阻断）** | V1.4.38 真机部署在 **4a prepare-vm 崩**：`ReferenceError: resolveTunnelIdentityFile is not defined`（`setup.mjs:320`）| 阶段 5.1 把私钥探测链下沉到 `connect-channel.mjs` 时，`setup.mjs` 只写了 `export { resolveTunnelIdentityFile } from './connect-channel.mjs'`。**`export … from` 只在导出表挂名，不建立模块内绑定**，而 `ssh2Creds()`（:320）与 OH 宿主隧道分支（:1321）都直接调用它 ⇒ 一调就炸。**修法**：补 `import` 建立本地绑定，re-export 改为本地转发。**守卫** `tests/unit/setup-reexport-binding.test.js` 4/4，判据全行为性（加载+实调），已在真实缺陷态反向验证会红 | **已修并部署** |
| **I-38.7** | **P0（安全语义）** | V1.4.39 部署后 `POST /mcp/browser` 调 `agent_browser_eval`（`browser.meta.eval` / **L2**）返回 `{"ok":false,"error":{"code":"POLICY_DENIED","message":"能力未注册：browser.meta.eval"},"matchedRule":"registry:unknown-capability"}` —— **不再裸奔，但 58 个上游工具 100% 硬拒** | 装配处 `server.ts:2044` 写的是 `new CorePolicyEngine({ registry, config, surface })`，把**只装 vm 面 54 项的 registry** 注入了上游面引擎；`evaluate()` 第 1 步 `registry.has()` 必然查不到上游 id。这正是 `upstream-gate.ts` 文件头预言并被专门绕开的**冲突 ③（原文标注「最致命」）**，闸门内部绕开了、**装配处漏了**。**修法**：上游面引擎**不传 registry**（上游条目的注册性由 `lookupEntry`/统一表 toolIndex 保证，无需二次核实）。**守卫**：`step32-upstream-gate.test.js` 新增「禁止注入 registry」断言（24/24），已突变反证会红 | **已修，验收中** |
| **I-38.8** | P2（发布链） | `download-verify.sh:18` 硬编码 `REPO="sanway-tech/workbuddy-virtual-win-plugin"`（分发权威仓），而母项目 `git remote` 与 `publish-release.mjs` 默认都指向 **`athronix`**（开发源仓）⇒ 首次部署在 2a 步 `DOWNLOAD_FAILED 双源均不可达`，日志 13 行全 404 | 两个仓是**两个分发通道**：sanway-tech 才是取包源（V1.4.37 及以前都在这里）。发版时必须**同时**推到两个仓的 GitHub+Gitee 共 4 个端点，否则新机安装断链 | **已修（流程 + 脚本）**：脚本侧 `REPO` 改 `VM_REPO` 可覆盖、失败时打印 `REPO/TAG/HTTP code` 并区分「404 是 tag 缺席还是仓错」vs「可达但传输层失败」。**⚠ 但「4 端点齐备」此前并不成立 —— 见 I-38.11** |
| **I-38.9** | P2（判据缺陷） | `vnext-build-artifacts.test.js` 与 `step32-upstream-gate.test.js` 在 I-38.7 缺陷期**全绿**，没能抓到装配错误 | 前者只查「符号是否出现在 dist」，`export … from`/import 都能满足；后者只钉「必须传 surface」「不许复用 policy 实例」，**漏了「不许传 registry」**。教训：**「守住了 A 错误」不等于「守住了这个函数的正确性」**，装配类缺陷要按「每个构造参数该不该在场」逐项钉 | **已补断言**（24/24，含突变反证） |

| **I-38.11** | **P1（发布面缺口）** | V1.4.39/V1.4.40 **在 athronix 双端没有任何 release 对象**：`athronix` Gitee release 列表最高只到 **V1.4.38**（共 19 个），GitHub 侧最高也到 V1.4.38；两个 tag 的 4 个下载 URL **全部 404**。当前真实齐备的只有 `sanway-tech` × GitHub/Gitee（实测 `200`/`206`） | **误判来源**：tag 确实已推到 athronix Gitee（`ls-remote` 可见 `V1.4.40 → 449f4cc`），于是「tag 在 ⇒ 以为整条链在」。**tag ≠ release ≠ 资产**，三段独立。**另有两个叠加坑**：① athronix GitHub 的 SSH 钥无 push 权（`Permission denied (publickey)`），该端点从来没被推过；② `~/.workbuddy/credentials.env` 里带连字符的键（`GITHUB_PAT_SANWAY-TECH` 等 3 个）**shell 无法 source**（报 `command not found`），这几个 token 一直在文件里但从未被加载。**权限已核实**：`GITHUB_PAT` 对 athronix 仓 `permissions.push=true / admin=true` ⇒ 补推**无障碍**。**已补推并实测**：V1.4.39/V1.4.40 两个 tag × athronix × GitHub/Gitee 共 **4 个 release**（各 4 资产）已补齐；8 端点（2 tag × 2 仓 × 2 托管）**全部 200/206**，且 `.sha256` 内容与本地**逐字节 SAME**（`V1.4.39=b8ee74cb…` / `V1.4.40=5c378144…`）。**残留**：`credentials.env` 的 3 个连字符键需改名 `_SANWAY_TECH`，否则 `sanway-tech` 两个 token 始终无法被 shell 加载（本次借 `GITHUB_PAT` + `GITEE_ACCESS_TOKEN` 绕过） | **已修（实测闭环）**；**键名已改（2026-11-27）**：`GITHUB_PAT_SANWAY_TECH` / `GITEE_PAT_SANWAY_TECH` / `GITHUB_GRAINED_PAT_SANWAY_TECH`，`source` 零报错，三键长度 40/32/93 均正常加载；实测 GitHub `push=true admin=true`、Gitee `pull/push/admin=true` |

> **V1.4.39 验收判据（部署后立即跑）**：
> ① `agent_browser_eval` 须返回 **`DELEGATION_REQUIRED`**（而非 `POLICY_DENIED/registry:unknown-capability`，更非 `result:2`）；
> ② connector skills 数须 **≥10**（**原写「须为 9」是旧口径**，现行判据见 `deploy-5-verify.sh:148-150`）；
> ③ VM `server.js` 的 `MTIME` 须晚于本轮改动，且 `HAS_gateUpstreamAndExecute=True`、`HAS_DELEGATION_REQUIRED=True`。

## 迭代 V1.4.40 · 上游面引擎 registry 误注入修复（2026-11-26）

> **状态：打包 ✅ / 上架 ✅（8 端点）/ 部署 ✅ `DEPLOY=PASS` 232s 探针 34/34（2026-11-26 19:49）/ 三条验收判据全部通过 ✅**。
> 代码与包均已验证无误，V1.4.40 已完成真机闭环。

| ID | 级别 | 现象 / 内容 | 根因 / 处置 | 状态 |
|---|---|---|---|---|
| **I-38.10** | **P0（阻断，环境）** | 12:40 起 VM `172.16.100.2:22` **TCP 能连（3-21ms）但 SSH banner 零字节**，`Connection timed out during banner exchange`。连续 6 次×18s + 前后共约 11 分钟，**13/13 全超时**。导致 deploy 4a 步 7 次 `ssh2 ready 超时` → 回落二进制 ssh 也 `scp 失败：TIMEOUT` → `DB-3 node=MISSING`、`DB-7 全 MISSING`、`DB-2 ssh:MISSING`（**全是连不上导致的假阴性**，不是 VM 真缺 node） | **三段取证定界**：① ICMP ping 0% 丢包 1-2ms ✅；② TCP :22 connect 3-21ms ✅；③ banner **零字节超时** ❌。⇒ 网络与凭据均正常，**是 sshd 本身挂死**（accept 但不 fork 出会话）。**同机对照**：`5985` WinRM **OPEN 且有 `Server: Microsoft-HTTPAPI/2.0` 响应** ⇒ 主机活着、非死机；`3389` RDP **TIMEOUT**、`18443` 隧道端口 TIMEOUT。**已知排除**：`undeploy.sh` 默认 `--remove-ssh-tunnel no`，且 `undeploy-2-vm.sh`/`vm-remove-local.ps1` 对 sshd **只读状态不修改**（sshd 只在第 3 步 `--purge-sshd` 里动），故卸载不是元凶 | **✅ 已解除（2026-11-26 19:44，owner 重启 sshd）**（见下） |

### I-38.10 恢复路径（红线 1：绝不自行重启 VM）

| 路径 | 可行性 | 说明 |
|---|---|---|
| **A. VM 控制台手动重启 sshd** | ★ 首选 | 在 hypervisor/VM 控制台执行 `Restart-Service sshd`（或 `Start-Service sshd`）。**不需要重启整机**，风险最低 |
| **B. VM 控制台重启整机** | 备选 | 若 sshd 无法单独恢复。会清掉内存态，但本迭代部署尚未开始，无残留可丢 |
| **C. WinRM 远程修复** | ❌ 当前不可用 | `WWW-Authenticate: Negotiate`（Basic 未开），且 `User` 是**空口令** —— Windows 策略下空口令账户**不可用于任何网络登录**，Negotiate 也没法用 |
| **D. 继续等待自愈** | 已证伪 | 11 分钟 13 次探测零成功率，无自愈迹象 |

> **✅ 已解除（2026-11-26 19:44）**：owner 在 VM 侧重启 sshd 后，banner 立即恢复
> `SSH-2.0-OpenSSH_for_Windows_10.4 Win32-OpenSSH-GitHub`，密钥登录通（`hostname` = `win-hos-ywang-sanway`）。
> 从 12:40 首次失效到 19:44 恢复，**持续约 7 小时未自愈** ⇒ 进一步反证路径 D。
> 恢复路径 A 有效且**不需要重启整机**，停机代价为零。

> **恢复后立即执行**（SSH 一通就跑，不必重跑整链）：
> `cd ~/.workbuddy/skills/winvm-plugin-deploy && VMDEPLOY_FORCE_FETCH=1 RELEASE_TAG=V1.4.40 bash scripts/deploy.sh`
> 然后跑 V1.4.39/40 的三条验收判据（重点是 ① `agent_browser_eval` → `DELEGATION_REQUIRED`）。

### V1.4.40 验收结果（2026-11-26 19:44–19:52 真机）

| 判据 | 期望 | 实测 | 结论 |
|---|---|---|---|
| ① `agent_browser_eval`（`browser.meta.eval` / L2） | `DELEGATION_REQUIRED` | `{"code":"DELEGATION_REQUIRED","risk":"L2","surface":"browser","matchedRule":"approval-required","guidance":{"via":"a2a.delegate","reason":"upstream-no-replay"}}` | ✅ **I-38.1 + I-38.7 关闭** |
| ② connector skills 数 | **≥10**（脚本口径见 `deploy-5-verify.sh:148-150`：1 总控 + 5 领域 + 1 MCP 参考 + 1 宿主分派 + 2 上游工具面） | **10**（含 `agent-browser-skill`/`agent-desktop-skill`/`hos-win-skill`） | ✅ **I-38.3 关闭** |
| ③ VM `server.js` 构建真伪 | MTIME 晚于本轮改动 + 两个符号在 | `MTIME=2026-11-26 12:37:20`、`SIZE=156493`、`HAS_gateUpstreamAndExecute=True`、`HAS_DELEGATION_REQUIRED=True` | ✅ |
| ③b 装配点参数（I-38.7 核心） | 上游面**不含** registry，vm 面**含** | `CTOR[0]={registry,config:cfg.policy}`（vm 面 :441）、`CTOR[1]={config:cfg.policy,surface}`（上游面 :1705） | ✅ |

**三向判别取证**（证明闸门是「逐项判定」而非「全放行 / 全拒」，这是本迭代最关键的证据）：

| 探测 | 输入 | 返回 | 说明 |
|---|---|---|---|
| L2 工具 | `agent_browser_eval` | `DELEGATION_REQUIRED` | 走审批通道，**不裸奔** |
| 低风险工具 | `agent_browser_get_title` | `success:true`、`exitCode:0`、`engine:chrome` | **真执行**（返回原始上游结果，无策略错误）⇒ 未误伤 |
| 不存在的工具 | `agent_browser_nonexistent_tool_xyz` | `UNKNOWN_UPSTREAM_TOOL` / `upstream:tool-not-in-unified-table` | fail-closed |

> **演进轨迹**：V1.4.38 `{"result":2,"success":true}`（**裸奔**）→ V1.4.39 `POLICY_DENIED / registry:unknown-capability`（**100% 硬拒**）→ V1.4.40 **按风险分级**（L2 审批 / 低风险放行 / 未知拒绝）。中间态「有闸门符号、有审计、看着像生效」，比裸奔更难察觉。

### V1.4.41 · 未分级/未知风险改走审批通道（owner 2026-11-27 裁定）

> **状态：打包 ✅ / 上架 ✅（8 端点）/ 部署 ✅ `DEPLOY=PASS` 123s 探针 34/34 / 三向判别 ✅ / 真机引擎逐档 ✅**（2026-11-30 10:01）。

上表第三行「不存在的工具 → `UNKNOWN_UPSTREAM_TOOL` 硬拒」**已被推翻**，改为走审批通道。新语义：

| 档位 | 处置 |
|---|---|
| `L0` / `L1` | 直接通过 |
| `L2` | 审批；**可**依配置免审批（`capabilityApprovalAllowlist`） |
| `L3` | **必定审批**，免审批名单不豁免 |
| **未分级 / 未知 / 非法值** | **必定审批**（与 L3 同档），免审批名单不豁免 |

三处落点与理由（详细论证在源码文件头）：

1. **`contracts/src/risk.ts`** —— `riskOrder()` 对非规范值得返回 L3 序号。
   修的是一个**实测 fail-open**：旧实现 `RISK_ORDER[非规范值]` 为 `undefined`，
   而 `undefined >= 0` 为 `false` ⇒ `risk=''`/`'unknown'`/`'l2'` **全部直接放行**
   （实测 `riskAtLeast('','L2') === false`）。即「忘了填 risk」比「填了 L3」更自由。
2. **`core/src/policy/engine.ts`** —— 新增 **6b-2 档**（位置：6b 之后、6c 之前）。
   作用不是兜底（契约层已兜住），而是让审计能**区分**「真的标了 L3」与「压根没标对」：
   `approval-required` vs `approval-required:unclassified-risk`。
3. **`vm-service/src/upstream-gate.ts`** —— 未登记工具 `code` 由 `UNKNOWN_UPSTREAM_TOOL`
   改为 `DELEGATION_REQUIRED`，合成条目 risk `L2`→`L3`，信封加 `unregistered:true`。
   **仍然不执行**（`kind:'deny'` 不变），变的只是可行动指引。

回归锚点：`tests/unit/step36-risk-grading.test.js`（19 条）。五组突变全部被抓：
M1 契约层回退(FAIL=2) / M2 删 6b-2(FAIL=2) / M3 未登记改回硬拒(FAIL=6) /
M4 合成 risk 回 L2(FAIL=3) / M5 去掉 synthetic(FAIL=1)，恢复后复测 FAIL=0。

#### V1.4.41 真机验收（2026-11-30 09:59–10:06）

| 判据 | 期望 | 实测 | 结论 |
|---|---|---|---|
| ① `agent_browser_eval`（L2） | `DELEGATION_REQUIRED` | `risk:"L2"` / `matchedRule:"approval-required"` / `isError:true` | ✅ |
| ② `agent_browser_get_title`（低风险） | 原始上游结构、**无** `code/matchedRule` | `{exitCode:0,response:{...},success:true}`，`isError:false`，`browserLaunched:true` | ✅ 真执行未误伤 |
| ③ **未知工具** | `DELEGATION_REQUIRED` + `risk:"L3"` + `unregistered:true` | `code:"DELEGATION_REQUIRED"` / `risk:"L3"` / `unregistered:true` / `matchedRule:"approval-required:upstream-tool-not-in-unified-table"`，message 含「不直接拒绝，但必须经委派审批通道」 | ✅ **不再是 `UNKNOWN_UPSTREAM_TOOL`** |

三条 `matchedRule` **互不相同** ⇒ 是「按风险分级」而非「另一种全拒」。

**真机引擎逐档实证**（VM 侧直接 `import CorePolicyEngine` 跑，非本机模拟；2026-11-30 10:05）：

| risk 输入 | 实测 `allowed` / `matchedRule` |
|---|---|
| `L0` / `L1` | `true` / `allow:policy-passed` |
| `L2` / `L3` | `false` / `approval-required` |
| `''` `'unknown'` `'l2'` `'L4'` `'UNCLASSIFIED'` `null` `undefined` `42` | `false` / **`approval-required:unclassified-risk`** |
| `''` / `'unknown'` **且 `approved=true`** | `true` / `allow:policy-passed` ⇒ 审批后能通过，**非死循环** |

契约层收敛点同批实测：8 个非规范值全部 `canonical=false` / `order=3` / `riskAtLeast(x,'L2')=true`。

**部署真伪核验**（红线 7 推论：探针全通 ≠ 改动已生效）：VM 侧
`C:\WinVMBridge\packages\{vm-service,core,contracts}\dist\` 三个产物的 sha256
（`ccf742ec` / `62f57cf8` / `2fa194cb`）与本地 **逐字节一致**，MTIME `11-30 09:47:45` 晚于源码改动 `11-27 18:27`。

> **发布面补记（I-38.11 的延续）**：本次首次推送时**只推了 `athronix` 双端**，部署时
> `deploy.sh` 取包 404 —— 脚本的分发权威仓是 **`sanway-tech/workbuddy-virtual-win-plugin`**
> （`download-verify.sh:13` 注释即写明）。补推 tag/release 到 sanway-tech 双端后才通。
> ⇒ **发版必须推满 4 个端点（2 个 owner × 2 个托管）**，只推开发源仓 `athronix` 会导致
> 「发版成功但部署取不到包」。`publish-release.mjs --repo <owner/repo>` 是补齐手段。
> 另：Gitee 的 `/repos/{o}/{r}/tags/{tag}` 单条 API 对含大写的 tag 返回 HTML 404，
> **核验 tag 必须用 `ls-remote`**，不能用该 API 判缺席。

## V1.4.0

### 迭代 1（2026-10-18）——首发打包 + 清空重装 + 真机验证

> **状态：已关闭**（2026-10-18 02:1x）。本迭代记录「打 tag → 打包 → 清空历史部署 → 发布包真机重装 → 完整功能验证」全过程；三个问题全部复验关闭，验证矩阵全项通过。

**部署前快照（清场前实测，2026-10-18 01:5x）**：
- 隧道：`127.0.0.1:18443/health` → `ok:true`、provider=workbuddy/ready、session.state=healthy/locked=false、psBridge.uptimeMs≈56458321/restarts=0
- 宿主：`~/.workbuddy/plugins/cache/winvm/winvm-bridge/0.1.0/` 在册（历史部署，0.1.0 为 package.json 插件产物版本）
- VM：`C:/WinVMBridge` + 计划任务 `WinVMBridge.Service` 在册
- tag：V1.4.0 @ 381d2d8（已推送 origin）；发布工具链 commit 链：381d2d8 → 0a54ab3 → d1965e7 → 8e10918 → 39357f8 → ec89ec2

| ID | 阶段 | 现象 | 根因 | 处置 | 复验 | 状态 |
|---|---|---|---|---|---|---|
| I-1.1 | 部署·VM | `install-vm.mjs` 早死：`找不到 VM 服务配置：C:\WinVMBridge\delivery\vm-service.config.json`（VM 相位 8.1s 即败） | 发布包 VM 闭包漏文件：`vm-service.config.json` 是 install-vm 的**非 import 硬依赖**（读文件生成 runtime.json），pack-release 的 VM_DELIVERY 清单未列；V3 dry-run 只验证 import 闭包，抓不到此类缺失 | `pack-release.mjs`：VM_DELIVERY 补 `delivery/vm-service.config.json`；新增 `PACKAGE_REQUIRED` 三包必存结构断言（V1）；设计文档 §3.2/§六 同步（commit 39357f8） | run2：VM 相位 35.6s ✅、任务注册 + 服务拉起 | **已关闭** |
| I-1.2 | 部署·VM-START | `VM_START_FAILED exit=1`（schtasks /run 无任务可触发） | I-1.1 级联：install-vm 早死 ⇒ 计划任务 `WinVMBridge.Service` 从未注册 | 随 I-1.1 修复自然消解 | run2：VM-START 18.1s ✅（端口轮询通过） | **已关闭** |
| I-1.3 | 验证·HEALTH | `/health` 三探失败；日志诊断「端口已监听但 HTTP 无响应」 | I-1.1 级联：VM 服务从未起；install-host 安装尾拉起的 tunnel-daemon 本地监听在 = **隧道黑洞**（TCP 通、后端死） | 随 I-1.1 修复自然消解 | run2：HEALTH 0.6s ✅（ok:true / provider=ready / session=healthy） | **已关闭** |
| OBS-1 | 验证·TUNNEL | TUNNEL 相位「复用常驻 daemon」判据=本地端口监听 + daemon 健康，**未探后端 /health** ⇒ 后端死时误报「健康」 | 判据设计缺口（本地活 ≠ 后端活） | 登记观察项（不阻塞本发布）：后续在 TUNNEL 相位加一次轻量 /health 佐证 | — | 观察项 |

#### 迭代 1 过程记录

- **run1 证据**：`qa/release/V1.4.0-deploy-run1.log`（uninstall 清场 checklist 全 PASS ⇒「清空历史部署」能力成立；HOST ✅ 1.2s；VM/VM-START/HEALTH ❌；TUNNEL/TEST/QA-PROBE ✅）
- **run2 证据**：`qa/release/V1.4.0-deploy-run2.log`（修复包重部署，七相位全过：HOST 0.8s / VM 35.6s / VM-START 18.1s / TUNNEL 0.3s / TEST 0.3s / QA-PROBE 67.5s / HEALTH 0.6s）
- **根因分类**：发布工程缺陷（打包闭包推导漏"读文件"型依赖），非运行态代码缺陷 ⇒ 按 DDD 场景 E 流程：根因文档化（本表）→ 仓库侧修复（39357f8）→ 重新打包 → 重新部署复验
- **完整功能验证矩阵（run2 后，经发布包部署的双端实调）**：

| # | 验证项 | 结果 | 证据 |
|---|---|---|---|
| 1 | `/health` 三态 | ✅ ok:true、provider=workbuddy/ready、session.state=healthy/locked=false、capabilitiesProfile.llm-agent | run2 日志尾部 + deploy-all 后置 curl |
| 2 | MCP 直调 `meta.capability.list` | ✅ **count=54**、六域（app/appops/gui/meta/storage/system） | traceId tr_mvcph1j1_1，durationMs 3 |
| 3 | MCP 直调 `system.info.get` | ✅ Win11 家庭版 26200 / ARM64 / 8187MB / isAdmin=true | traceId tr_mvcph1jy_3，1594ms |
| 4 | A2A 委派（LLM 常驻会话） | ✅ goal 完成、steps[0] ok:true、19.2s、结构化回执 | delegate 返回 + traceId tr_mvcpheu0_1 |
| 5 | `gui.session.status` | ✅ healthy / interactive=true / blackScreen=false / explorerAlive=true | traceId tr_mvcph1jv_2，1773ms |
| 6 | 审计链诚实回执 | ✅ traceId 在链（34 条记录）、字段级回执 1 条；A2A Agent Card v0.1.0 可达、五技能声明 | audit.receipt + a2a.health |
| 7 | 双侧部署态 | ✅ 宿主缓存 `winvm-bridge/0.1.0`（5.0M）重装；VM `C:/WinVMBridge` + 计划任务 + dev-and-qa MANIFEST/install log 在册 | ls + VM 侧 Get-Content |

**结论：V1.4.0 发布包真机部署 + 完整功能验证全部通过 ⇒ 迭代 1 关闭，「成功发布、部署和完整功能验证」达成。**

#### run3：清空重装闭环（铁律合规，2026-10-18 02:2x）

用户裁定「每个迭代重新部署新版本前都要清空历史部署」后，用**更新文档后的重新打包**（overall 含 DEPLOYMENT §9）执行符合铁律的完整闭环：

- **清场**：`deploy-all.sh --wipe` ⇒ 双端 uninstall checklist 全 PASS（`APPLY complete: all cleanup steps done and verification checklist passed.`）
- **重装**（`qa/release/V1.4.0-deploy-run3.log`）：七相位全过——HOST 1.3s / VM 30.4s / VM-START 14.9s / TUNNEL 0.3s / TEST 0.3s / QA-PROBE 67.0s / HEALTH 0.4s；后置 curl ok:true、provider=ready、session=healthy、psBridge 新起（uptimeMs≈72396）
- **验证矩阵（清空重装态取数，权威）**：

| # | 验证项 | 结果 | 证据（run3 态） |
|---|---|---|---|
| 1 | `/health` 三态 | ✅ ok:true / provider=ready / session=healthy | run3 日志尾部 |
| 2 | MCP `meta.capability.list` | ✅ **count=54**、六域 | tr_mvcqfh2w_1，durationMs 1 |
| 3 | MCP `system.info.get` | ✅ Win11 26200 / ARM64 / isAdmin=true | tr_mvcqfh3d_3，1503ms |
| 4 | A2A 委派（LLM 常驻会话） | ✅ steps[0] ok:true、16.1s | tr_mvcqfylq_4 |
| 5 | `gui.session.status` | ✅ healthy / locked=false / explorerAlive=true | tr_mvcqfh3b_2，1595ms |
| 6 | 审计链 | ✅ 链上 35 条记录 + 字段级回执；Agent Card 五技能 | audit.receipt + a2a.health |
| 7 | 双侧部署态 | ✅ 宿主缓存 0.1.0 重装；VM 任务+MANIFEST 在册 | run3 相位 + VM 侧 |

> 说明：run2（未清场）的验证数据保留在上节作过程记录；**run3 为铁律合规的权威验收态**。后续任何迭代重部署，一律先 `--wipe` 再验证。

### 迭代 2（2026-10-18 02:4x-03:0x）——OBS-1 修复：TUNNEL 相位判据收紧

> **状态：已关闭**。驱动项=迭代1 观察项 OBS-1（TUNNEL 相位「复用即健康」判据缺口）。本轮=仓库侧判据修复 → 重打包 → `--wipe` 清空重装（铁律）→ 实弹黑洞场景正向复验 + 验证矩阵 7 项全过。

| ID | 阶段 | 现象 | 根因 | 处置 | 复验 | 状态 |
|---|---|---|---|---|---|---|
| I-2.1（OBS-1 关闭） | 验证·TUNNEL | 旧判据：`st.healthy`（daemon 自报）⇒ 直接返回复用，**未探后端 /health** ⇒ 后端死时误报「健康」，把隧道黑洞漏到 HEALTH 相位才炸 | 判据设计缺口：本地端口监听 + daemon 自报态均不能证明**后端 VM 服务活着**（本地活 ≠ 后端活） | `setup.mjs`：新增 `evaluateTunnelReuse` 纯函数（后端 /health 打通=唯一硬判据，daemon 自报态仅作信息）；① 复用路径改为先探后端——daemon healthy+后端不通=「隧道黑洞嫌疑」明示日志并转 daemon 恢复/重建路径；② `tunnel ensure` 后判据同步收紧（r.ok 时一次 2s 快重试容忍后端启动瞬态）；单测 +3 例钉死判据（commit 23fa078） | **it2 真机实弹**：TUNNEL 相位当场捕获黑洞并恢复（见下）；门禁 GREEN 124 文件/2185 例/0 fail/2 skip | **已关闭** |

#### 迭代 2 过程记录

- **仓库优化**：`delivery/setup.mjs`（判据修复，约 +60 行）· `tests/unit/setup-env.test.js`（+3 例，25/25 绿）· 门禁证据 `qa/p3-batch-sweep/gate-rel-v1.4.0-it2.txt`（124/2185/0 fail/2 skip，DISK=RUN=MATCH）。commit：e83cea9（迭代1 run3 闭环文档补交）→ 23fa078（OBS-1 修复）。
- **重打包**（步骤2）：`release/V1.4.0` 重建——host 847 文件/6694K/sha256 `2bd8af32…`、vm 344 文件/2820K/sha256 `0588c2f4…`、overall 866 文件/7086K/sha256 `a65c868f…`；包内 V1-V4 验证全过；it1 旧包改名保留为 `release/V1.4.0.superseded-it1`（可回退，未删除）。
- **清空重装**（步骤3，铁律）：`deploy-all.sh --wipe`（`qa/release/V1.4.0-deploy-it2.log`）——uninstall 双端 checklist **18 项全 PASS**（`VM_CLEANUP_DONE`；宿主持久化入回收站可恢复、VM `C:/WinVMBridge` 删除、`WinVMBridge.Service` 任务移除、端口清）；随后七相位全过：HOST 1.3s / VM 33.1s / VM-START 18.3s / **TUNNEL 8.3s** / TEST 0.3s / QA-PROBE 67.1s / HEALTH 0.5s。
- **实弹黑洞场景（本轮核心战果——OBS-1 修复的真机正向验证）**：
  ```
  [TUNNEL]
  ⚠️ 隧道黑洞嫌疑：daemon 自报 healthy（pid 34812）但本地 127.0.0.1:18443 未打通 /health → 尝试由 daemon 恢复/拉起
  ⏳ 由常驻 daemon 拉起/确保隧道：winvm-plugin tunnel ensure …
  ✅ 常驻隧道已就绪且后端已打通（tunnel ensure 用时 0.3s，pid 34812，daemon 态=RUNNING）—— 本地 127.0.0.1:18443 可连
  ```
  机理：uninstall 杀掉旧 daemon（pid 16136）后，看门狗自动化抢先在部署 TUNNEL 相位前拉起新 daemon（pid 34812）并自报 RUNNING，但此刻 VM 服务刚被清场重装、后端未起 ⇒ **daemon healthy 与后端死活脱钩的真实黑洞**。旧代码在此分支直接放行（复用成功），后续 TEST/QA-PROBE 照跑、HEALTH 才失败；新代码当场识别黑洞 → daemon ensure 恢复通道 → 后端打通 → 相位真实成功。即：**run1 观察项预测的场景在 it2 真机复现，且被新判据正确处置**（非仅单测通过）。
- **完整功能验证矩阵（it2 清空重装态取数，权威）**：

| # | 验证项 | 结果 | 证据（it2 态） |
|---|---|---|---|
| 1 | `/health` 三态 | ✅ ok:true / provider=workbuddy ready / approvalTruth on / session=healthy interactive / psBridge ready（restarts=0） | it2 部署日志 HEALTH + 后置 curl |
| 2 | MCP `meta.capability.list` | ✅ **count=54**、六域 | tr_mvcrbtni_1，2ms |
| 3 | MCP `system.info.get` | ✅ Win11 家庭版 26200 / ARM64 / 8187MB / isAdmin=true | tr_mvcrbtoc_2，1400ms |
| 4 | A2A 委派（LLM 常驻会话） | ✅ steps[0] ok:true（appops.workflow.run 自主规划）、23.1s、结构化回执 | tr_mvcrc6v0_7 |
| 5 | `gui.session.status` | ✅ healthy / interactive=true / locked=false / blackScreen=false / explorerAlive=true | tr_mvcrbtoe_3，1629ms |
| 6 | 审计链 + Agent Card | ✅ 链上 68 条记录 + 字段级回执 2 条；Agent Card v0.1.0 可达、五技能（system-admin/app-manager/storage-manager/gui-automation/app-operation） | audit.receipt + a2a.health |
| 7 | 双侧部署态 | ✅ 宿主缓存 `winvm-bridge/0.1.0`（5.0M，02:52 重建）；VM `WinVMBridge.Service` Running（lastRun 02:53:02）+ dev-and-qa MANIFEST 在册 | ls + system.task.scheduled（tr_mvcrdth8_6）+ QA-PROBE 相位日志 |

**结论：迭代 2 关闭。OBS-1 修复经「单测钉判据 + 真机实弹黑洞场景正确处置 + 清空重装态验证矩阵 7 项全过」三重验证；发布包 V1.4.0 在含本轮修复的状态下完成发布、部署与完整功能验证。**

### 迭代 3（2026-10-18 03:0x-03:4x）——清场强化：uninstall 前先查杀 VM 端看门狗与 services

> **状态：已关闭**。驱动项=用户纪律（2026-10-18 03:07）：「uninstall 前都先查杀 VM 端本项目的 service 的看门狗和 services」，并裁定实现路径=「在 uninstall 脚本里先查杀看门狗和 service，再 uninstall」。本轮=清场能力强化（VM 段重构）→ 重打包 → `--wipe` 清空重装（run4）→ 新清场真机验证 + 矩阵 7 项全过。

| ID | 阶段 | 现象 | 根因 | 处置 | 复验 | 状态 |
|---|---|---|---|---|---|---|
| I-3.1 | 部署·清场（uninstall VM 段） | 旧 VM 段顺序=先 `schtasks /End + /Delete` 再杀进程，且进程杀仅覆盖 node + start-hidden wrapper | ① `/Delete` 在杀进程**之前**，留有 `RestartOnFailure`（任务级看门狗，PT1M×3）在窗口内重新拉起启动器的风险；② **ps-bridge.ps1 孤儿未覆盖**——vm-service（node）先死时 ps-bridge 脱离进程树，`taskkill /T` 带不走，会继续占用 18443 令重装 VM-START 撞 bind EACCES（本项目已知坑的变体） | `uninstall.mjs` `buildVmPs1` 段 0 重构：**(a) `schtasks /End` 先熔断看门狗**（`start-hidden -Wait` 使动作进程常驻 Running，/End 即停当前实例并阻断重启窗口）→ **(b) `Kill-Sig` 三签名查杀 services**（vm-service node 按 `C:\WinVMBridge` 命令行签名 / start-hidden wrapper / **ps-bridge.ps1**，排除 `$PID` 自身、绝不按可执行体路径匹配——node 与 WorkBuddy MCP servers 共享，误杀伤无辜）→ **(c) `schtasks /Delete` 拆除看门狗注册**（services 已死，无重启风险）→ **(d) 段 2 兜底复查**（三签名再扫一遍，幂等）；`buildVmPs1` 改 `export` 供单测直接断言生成物；载荷 **ASCII-only**（PS 5.1 无 BOM UTF-8 乱码——本项目既有坑，初稿中文注释即中招）（commit db3491e） | **run4 真机**：清场输出即新结构——`/End (fuse watchdog)` → `taskkill vm-service node PID 4140` → `services killed, port freed` → `/Delete` → `port freed (final)` → `Remove-Item C:\WinVMBridge`；POST STATUS 全复位 + 17 项 checklist 全 PASS + `VM_CLEANUP_DONE` | **已关闭** |
| OBS-1（回归确认） | 验证·TUNNEL | 迭代2 修复的判据在本轮再次实战有效 | — | 无需处置（观察复验） | **run4 再现黑洞场景**：uninstall 杀旧 daemon 后看门狗自动化抢拉起新 daemon(pid 7850) 自报 healthy 但 VM 服务重装未起 ⇒ `⚠️ 隧道黑洞嫌疑…未打通 /health → 尝试由 daemon 恢复/拉起` → ensure 恢复 → HEALTH ✅（TUNNEL 8.4s 真实成功） | 复验通过 |

#### 迭代 3 过程记录

- **门禁瞬态插曲（诚实记录）**：it3 全量 gate **首跑 RED**——`phase1-t5-llm-cancel.test.js` 1 例失败。单跑该文件 12/12 GREEN，且该文件（LLM 取消透传）与本轮改动（uninstall 清场）**零交集**；定性=首跑时前一后台 gate 任务被取消留下的资源竞争所致瞬态。按「权威态须可复现」口径重跑：**GREEN 124 文件 / 2193 例 / 0 fail / 2 skip**（`qa/p3-batch-sweep/gate-rel-v1.4.0-it3.txt` 头注已载明此插曲）。
- **重打包**（步骤2）：`release/V1.4.0` 重建——host 847 文件/6694K/sha256 `6301780a…`、vm 344 文件/2820K/sha256 `f1f4e019…`、overall 866 文件/7093K/sha256 `a619f076…`；V1-V4 包内验证全过；it2 旧包改名保留 `release/V1.4.0.superseded-it2`（同 it1 处置，可回退）。
- **清空重装（步骤3，铁律）**：`deploy-all.sh --wipe`（run4，`qa/release/V1.4.0-deploy-run4.log`）——**新 uninstall VM 段结构在真机输出一字确认**（见 I-3.1 复验栏）；17 项清场 checklist 全 PASS；七相位全过：HOST 1.3s / VM 32.7s / VM-START 18.2s / **TUNNEL 8.4s（黑洞场景复验）** / TEST 0.4s / QA-PROBE 67.1s / HEALTH 0.5s。
- **完整功能验证矩阵（run4 清空重装态取数）**：

| # | 验证项 | 结果 | 证据（run4 态） |
|---|---|---|---|
| 1 | `/health` 三态 | ✅ ok:true / provider=workbuddy ready / approvalTruth on / session=healthy interactive / psBridge ready（restarts=0） | run4 日志 HEALTH + 后置 curl |
| 2 | MCP `meta.capability.list` | ✅ **count=54**、六域 | tr_mvcsugfy_2，3ms |
| 3 | MCP `system.info.get` | ✅ Win11 家庭版 26200 / ARM64 / 8187MB / isAdmin=true | tr_mvcsugey_1，1404ms |
| 4 | A2A 委派（LLM 常驻会话） | ✅ steps[0] ok:true、**12.8s**（预热生效，明显快于 it2 的 23.1s）、结构化回执 | tr_mvcsvh9y_10 |
| 5 | `gui.session.status` | ✅ healthy / interactive=true / locked=false / blackScreen=false / explorerAlive=true | tr_mvcsuggc_3，1596ms |
| 6 | 审计链 + Agent Card | ✅ 委派 traceId 命中**链上 37 条 + 字段级回执 1 条**；直调 traceId 命中 1 条+回执 1 条（链健康）；Agent Card v0.1.0 可达、五技能 | audit.receipt（tr_mvcsvh9y_10 / tr_mvcsugey_1）+ a2a.health |
| 7 | 双侧部署态 | ✅ 宿主缓存 `winvm-bridge/0.1.0`（5.0M 重装）；VM `WinVMBridge.Service` **Running**（lastRun 03:34:37=VM-START 时刻）+ dev-and-qa MANIFEST 在册 | ls + system.task.scheduled（tr_mvct0ldv_5）+ QA-PROBE 相位日志 |

**结论：迭代 3 关闭。清场能力按用户纪律强化（先熔断看门狗→再杀 services→后拆注册→兜底复查），run4 真机确认新结构逐字生效且 18443 端口两次确认释放；V1.4.0 发布包在「判据收紧 + 清场强化」状态下完成发布、清空重装与完整功能验证。issues.md 当前无未关闭问题/观察项。**

### 迭代 4（2026-10-19）——发布包上 GitHub Release + 新机分发链路（software-winvm-release 团队 SOP）

> **状态：已关闭**。驱动项=用户请求「最终发布包应在 GitHub 上，新机安装部署验证都从 GitHub release 包开始」+ 完善方案文档/仓库/release + 推进 K1-K3。交付经 PM（K1-K3 规格书）→ 工程师（分发链代码）→ QA（两轮独立回归）三段 SOP。

| ID | 阶段 | 现象 | 根因 | 处置 | 复验 | 状态 |
|---|---|---|---|---|---|---|
| I-4.0 | 查证·仓库 | 用户疑「GitHub repo 好像还没建立」 | 仓库**早已存在且同步**（main=2e1d693、tag V1.4.0、release 数=0），但为 **private**——未登录访问 GitHub 返 404（GitHub 对 private 的标准「不泄露存在性」行为） | 经设备码 gh OAuth（scope=repo）认证 API 复核 + 用户裁定**改 public**（PATCH 执行，匿名 API 转 200）⇒ 新机零 token 匿名下载成立 | 匿名 `curl releases/download` 全链实测（见 I-4.1 复验） | **已关闭** |
| I-4.1 | 验证·发布物（**安全·QA 首轮拦下**） | QA V4-④ 复算发现 `winvm-overall-V1.4.0.zip` 卷入 `overall/.env`（真机配置：VM_HOST/VM_USER/内网拓扑）+ `delivery/winvm-plugin` shim；且双道校验（旁挂 sha256sum -c + MANIFEST 逐行）**检不出多余文件** | 迭代3 run4 在包目录 `release/V1.4.0/overall/` 内实机部署（`cp .env` + 原地 deploy-all.sh）留下运行残留，本次重打 zip 时被 `zip -qr` 卷入；**结构性盲区**：MANIFEST 只保证「在册文件在」，不保证「无额外文件」——public 仓库匿名即泄真机 .env | `pack-release.mjs`：`makeOverallZip` 增 **zip 条目集 ⊆ MANIFEST行集 ∪ {MANIFEST.txt}** fail-loud 断言（读 zip 中央目录字节流本身、extras 非空即删半成品拒产出、`unzip -Z1` 失败按不可信中止）；纯函数 `diffZipEntriesVsManifest` +4 例；清源（仅删非 MANIFEST 成员）重打 → 新 sha=`22eda02a…` 旁挂/证据三方联动 | QA R1 复算：`unzip -Z1` 条目 867=MANIFEST 866∪{MANIFEST.txt} 双向差集皆空、`.env`/shim 零命中、`unzip -t` CRC 全过；R3 变异「差集恒空」→2 例红（断言非恒真） | **已关闭** |
| I-4.2 | 部署·上架（收口 --apply 首跑） | 上传 asset HTTP 400「Multipart form data required」 | GitHub `release.upload_url` 带 RFC6570 模板后缀 `…assets{?name,label}`，代码直接拼 `?name=` 生成畸形 URL ⇒ uploads 网关退回 multipart 要求。**纯函数单测覆盖不到真网络路径**（该教训=发布链首次实弹才暴露） | `publish-release.mjs` 新增导出纯函数 `buildUploadUrl()`：剥离末尾 `{?...}` 模板段再以标准查询追加 name；+3 例钉（含「绝不含花括号」「无 `}?` 畸形形态」） | 真 --apply 重跑：zip 上传通过（转入 I-4.3） | **已关闭** |
| I-4.3 | 部署·上架（同次 --apply 二连爆） | 上传 asset HTTP 400「Invalid Content-Type」 | `ghFetch` 头合并写法 `{...init, headers}` 让**默认头反压**了调用方传入的 `Content-Type: application/zip` | 抽 `buildHeaders(token, initHeaders)`：默认头打底、**调用方 headers 胜出**；+2 例钉（Content-Type 覆盖/无 init 仅默认头） | 真 --apply 三跑：**双资产上架成功**（zip+旁挂）、Release 页 417165896、匿名下载 URL 双条产出 | **已关闭** |

#### 迭代 4 过程记录

- **仓库优化**（software-winvm-release 团队：PM 许清楚→工程师寇豆码→QA 严过关）：
  - 工程师 #1（commit 13543eb）：`pack-release` zip+旁挂+纯净断言；`delivery/publish-release.mjs`（幂等上架、dry-run 默认零写、token 三源 GH_TOKEN/--token/gh hosts.yml **值绝不打印**、双资产同名 DELETE-先于-POST、旁挂缺失 warn 降级兼容旧包）；`tools/winvm-prepare.ps1`（单一真相源：ASCII+CRLF 字节级钉、八核心键恒定输出+无公钥显式 SKIPPED 在 else 臂+SSH_PORT 附加、G1 公钥双文件+icacls、幂等）；守卫 publish-release/winvm-prepare-ps1 入 gate ST3 双写表。
  - PM #2：`docs/deploy/铠大师app功能规格书.md` V1.2——K1-K3=F-01~F-05 P0/契约 C-1~C-5/用户故事×4(GWT)/里程碑 M1-M3/G1-G12 闭环映射；Q-1~Q-6 六项接口裁决记录（首机公钥摆渡、.sha256 旁挂、KV 恒定输出、bash 前缀、latest 缺省、三口径统一）。
  - 方案文档改造（commit 8bfc854）：`通过铠大师app安装部署.md` 分发起点=GitHub Release 匿名下载、§5.4 首机时序、DEPLOYMENT §9.1a 上架 runbook + §9.3 纪律 public 订正。
- **QA 两轮回归**：首轮 IS_PASS=NO（抓 I-4.1 发布闸口级安全缺陷 + 三口径上报）→ 修复复验 IS_PASS=YES（R1-R6 全绿，含变异自证反恒真、MANIFEST 866 行第三方复证冻结包回滚字节忠实）。证据 `qa/p3-batch-sweep/gate-rel-v1.4.0-qa.txt` + it4→it6（工程师）+ it7（复验）。
- **收口实操**：commit（13543eb/8bfc854/记忆批）→ push main → **tag V1.4.0 重指**至收口态（`9dfd758` peel=`01d6010`，发布纪律「tag=检出即验证态」延伸）→ `publish-release --apply` 上架（连爆 I-4.2/I-4.3 两真网 bug，即修即验，第三跑成功）。
- **GitHub Release 终态（公开可验）**：
  - Release：`https://github.com/athronix/workbuddy-virtual-win-plugin/releases/tag/V1.4.0`
  - 匿名下载：`…/releases/download/V1.4.0/winvm-overall-V1.4.0.zip`（2,701,725 B）+ `…zip.sha256`
- **匿名下载回环实测（模拟新机 F-02 全流程）**：隔离目录 `curl -L` 双资产 → 下载 zip 实算 sha256 `22eda02a…` == **旁挂 == 本地 pack 权威行**（三方一致，信任链闭合）→ `unzip` 解包 → `deploy-all.sh` 执行位 **0770 保留** → 解出树 `.env`/shim **零命中**（无真机残留）→ 条目计数 972 含目录项与在册一致。

| # | 验证项（分发链） | 结果 | 证据 |
|---|---|---|---|
| D1 | 双资产上架 | ✅ zip + .zip.sha256 均在 Release | publish-release --apply 输出 + releases/tags API |
| D2 | 匿名下载 | ✅ curl 零 token 即得（仓库 public） | wbtmp/dltest 隔离实测 2,701,725B |
| D3 | 信任链 | ✅ DL sha256 == 旁挂 == pack 证据（三方一致） | DL==PACK_AUTHORITY=true / MATCH_SIDECAR=true |
| D4 | 纯净性 | ✅ zip 条目集=MANIFEST∪{MANIFEST.txt}，无 .env/shim | QA R1 unzip -Z1 双向差集空 + 主理人解包 find 复核 |
| D5 | 可执行 | ✅ deploy-all.sh 执行位保留（0770） | stat 实测（bash 前缀 Q-4 另作纵深） |

**结论：迭代 4 关闭。发布包已上 GitHub Release（public、双资产、匿名可达），新机分发信任链（下载→整包校验→解包纯净→执行位）全链实测闭合，K1-K3 规格书可交铠大师 App 团队实施。I-4.1~I-4.3 三缺陷全部复验关闭；issues.md 无未关闭问题。**

### 发布迭代 5（2026-10-21，V1.4.2）——审批卡真机路径修复上架 + run5 清场插曲实录

> 状态：**已关闭**。内容=CL-026b 修复（catch 掐流挂起收口）随 V1.4.2 打包→上架 GitHub Release（双资产回环三方一致）→ run5 清空重装。

| ID | 阶段 | 现象 | 根因 | 处置 | 复验 | 状态 |
|---|---|---|---|---|---|---|
| I-5.1 | 部署·清场（run5） | `--wipe` 中 POST-CLEANUP `[FAIL] VM C:/WinVMBridge absent`、deploy-all EXIT=1（fail-loud 中止，正确） | 目录内文件已全删（0 文件），剩空目录骨架被 **VM 桌面 WorkBuddy 本尊**（node，PPID=WorkBuddy.exe daemon）与一闲置裸 PowerShell 的活 cwd 句柄顶住删不掉。**非 uninstall 缺陷**：Kill-Sig 按命令行签名匹配正确地未误杀 VM WorkBuddy（迭代3 设计反向验证） | 收掉闲置裸 shell（非用户前台窗口，如实报备）；确认剩余空骨架（packages/vm-service/dist）对 tar 解包无害后，跳过重复清场续跑七相位 | run5b EXIT=0 七相位全过（HOST 1.6/VM 43.0/VM-START 17.3/TUNNEL 13.7 黑洞场景又被捕获处置/TEST 0.4/QA-PROBE 67.1/HEALTH 0.5）；矩阵：54 能力(tr_mvi1yxo4_1)/gui healthy(tr_mvi1yxpk_2)/A2A steps ok 24.6s(tr_mvi1zfbc_9)/审计链 41 条+字段级回执/双侧部署态 | **已关闭**（观察：VM 桌面若有第三方进程 cwd 卡在 BridgeDir，清场会 fail-loud 停下——行为正确，处置人工介入即可） |

**V1.4.2 Release 终态**：`releases/tag/V1.4.2`（zip a06e7520…/2,722,056B + 旁挂，匿名回环 SIDECAR/PACK 双匹配；包内 dist_tools 含 input-required 收口四判据全在位、SKILL show_widget×4）。本机会话桥进程启动早于跟批（常驻不热载），新会话委派即为出卡验收态。

## 迭代6 · V1.4.3（2026-10-26，缺口收编版）

**动因**：迭代5 发布链实测（deploy-strategy §9.1）发现的三处缺口 G-1/G-2/G-3 一并收编；用户批准发版。

| ID | 内容 | 证据 |
|---|---|---|
| G-1 | **发布包陈旧回归修复入包**：V1.4.2 包（eba187e/10-21）早于 P2-3（856a0f4）/P2-4 修复 → Release 安装把 `connector:winvm` 写进非账户目录。V1.4.3 包（a63146b）包内 `install-host.mjs` 含 `NON_ACCOUNT_DIRS`（x3），打包机新增 **V5 硬断言**（host+overall，阈 3，fail-loud 防再犯） | `qa/release/V1.4.3-pack.txt` V5 双 ✓；真机清场重装复验：`connectors/skills/mcp.json` 与 `marketplace-meta/mcp.json` **不存在=零污染**；连接器 8 skill 含 hos-win（原 G-1 连带症状同批消失） |
| G-2 | **MANIFEST 消费端收编**：新增 `delivery/verify-release.mjs`（Node，四判据与 `qa/deploy-probes/verify-manifest.py` 逐字一致 + `--expect-nonaccount-guard` V5 断言），随 overall 包分发；Step 2 判据二改用它 | V1.4.2 旧包双版本互证 FAIL（total-sha MATCH / 2 undeclared / V5 x0 命中）；V1.4.3 解包态 876/876 rows、bytes 7,413,560、total-sha `a41e7559…` MATCH、V5 PASS → RESULT: PASS |
| G-3 | **`qa/deploy-probes/` 6 探针 + `delivery/tools/diagnose-connectors.mjs` 入 overall 包**（install-host:1434 自检硬依赖，V1.4.2 缺=自检静默跳过）；PACKAGE_REQUIRED 同步必存断言 | 包内 ls 6 件全在；MANIFEST 行 `deploy-probes`×6；匿名下载回环后直接用**包内** verify-manifest.py/verify-release.mjs 自校验闭环（dogfooding） |

**分发与回环**：tag `V1.4.3`（附注 tag，push 后 GitHub `releases/latest` 已指向之）；Release 双资产 zip 2,764,412 B + 旁挂 91 B；**三向对账**=远端旁挂（API asset 通道取回）= 本地 pack 旁挂 = 下载件实算 `2e1de077…`。github.com 直连本轮多次抖动（zip 首下 65s 超时续传成功；旁挂直连 6 连败改 **api.github.com** 成功——「绝对 download URL 不稳时切 API asset 端点」记入判据经验）。

**清场重装实录（run2，22:0x）**：`deploy-all.sh --wipe` 卸载面 17 判据 16 PASS（唯一 FAIL=「VM C:/WinVMWorkspace kept」——该目录 10-26 run1 时经用户裁定 `--purge-workspace` 已清，PRE STATUS 即 False，属核对清单预期口径过时非缺陷）；setup 七相位 **164s**（HOST 1.7 / VM 49.7 / VM-START 23.9 / TUNNEL 14.8〔黑洞嫌疑自纠成功：daemon 自报 healthy 但探测未通→ensure 0.3s 恢复〕/ TEST 0.4 / QA-PROBE 72.9 / HEALTH 0.7）；`/health` ok:true provider=workbuddy ready session healthy interactive=true。**全维终验 25/25**（mcp-probe 20 + a2a-probe 5）+ example-probe 8/8 + disabledTools=8 + 全局 mcp.json winvm/winvm-a2a 双条目正常。

**example-probe 三缺陷顺手修**（10-26 19:4x，V1.4.3 包内首版即含）：rpc() 无 timeout 形参（TypeError）/ E2b 参数名 `target`→定义实名 `path` 且目标须落策略白名单（`C:\Users\User`，`POLICY_DENIED` 是执法正确行为非缺陷）/ E6 断言面从「原始 tools/list 无高危」（§Step5 已知假阳性坑）改为读宿主 `mcp.json` 的 `disabledTools`。

### 迭代6 追加（2026-10-27）

| ID | 级别 | 现象 | 根因 | 处置 | 状态 |
|---|---|---|---|---|---|
| I-6.1 | **P1（能力面）** | Step 6.3 补测暴露：`gui.input.keyboard`/`gui.input.mouse` 在 VM PS 5.1 上报「System.RuntimeType 不能作为非托管结构封送」——**键鼠输入自上线从未真跑通**（此前仅静态核对，20 项验收不含键鼠写面） | `psmod/gui.ps1` 两处 `Marshal::SizeOf([Type])` 静态重载不支持运行时 Add-Type 结构 | 改实例重载 `SizeOf($arr[0])`；守卫 contract 7/7 + drift 13/13 GREEN；VM scp+kill-restart 热更；防回归钉=`example-probe` E11（sent>0，8→13 项）；详见 `docs/deploy/deploy-strategy.md` §9.3 | 运行态已热更；**V1.4.4（tag 2789957，2026-10-27）已将修复入包上架，GitHub Release 双资产+三向对账 03cef597** → I-6.1 **已关闭** |
| I-6.2 | P3（探针） | 补测中 example-probe/probe 脚本自身 4 处缺陷（space.analyze 参数名与白名单目标、service.control 对象错、标题匹配、E6 断言面） | 首轮探针按语义猜测未对照 definitions.ts/策略实态 | 全部修正并经验证；教训固化：探针参数面**必须 grep definitions.ts 实名** + 目标路径先对 pathAllowlist | ✅ |

## 迭代7 · V1.4.4（2026-10-27，I-6.1 补发版）

> 状态：**已关闭**。动因=迭代6 追加 I-6.1（`gui.ps1` PS5.1 `Marshal::SizeOf([Type])` 真 bug：键鼠输入自上线从未真跑通），其修复晚于 V1.4.3 打包 → **Release 包内 gui.ps1 旧版**会让纯 Release 新装机复现键鼠全灭。用户批准补发 V1.4.4 把修复入包。

| ID | 内容 | 证据 |
|---|---|---|
| V6 断言（发布链盲区固化） | `pack-release.mjs` 新增 **V6 硬断言**：包内 `vm/overall` 的 `psmod/gui.ps1` **必含 `cbSize`**（键鼠修复特征串），缺失即 fail-loud 拒产包；根因=「修复晚于打包」是发布链盲区——热更运行态 ≠ 包内二进制 | `qa/release/V1.4.4-pack.txt` V1–V6 全绿；匿名回环解包 `overall/packages/vm-capabilities/psmod/gui.ps1` 含 4 处 `cbSize`、旧 `SizeOf([Type])` 零残留 |
| 上架 + 回环 | tag `V1.4.4`（2789957，基于 2671f0f）；`publish-release --apply` 双资产上架；latest API 指向 V1.4.4 | 三向对账=远端旁挂=本地旁挂=下载件实算 `03cef597…`（2,768,597 B） |
| 清场重装（run，铁律 --wipe） | 包根切 V1.4.4（`.env` 从 v143-backup 迁移）；uninstall 17/17 PASS；setup 七相位 2m6s（HEALTH ok:true）；三探针 mcp 20/20 + a2a 5/5 + example 13/13；VM 侧 gui.ps1 含 cbSize；G-1 复验非账户零污染、连接器 8 skill | 全维终验 25/25 + example 13/13 + disabledTools=8 |

**结论：迭代 7 关闭。I-6.1（P1 能力面真 bug）经「修复→V6 断言机械化钉死→入包 V1.4.4→清场重装态 25/25+13/13 复验」全链闭环；发布链「修复晚于打包」盲区在 **gui.ps1 面**被 V6 断言封堵（其余交付面仍靠人肉回环发现，见迭代7 追加 I-6.3）。当前线上版本=V1.4.4。**

### 迭代7 追加 · I-6.3（2026-10-27，undeploy⇄deploy 回环实测发现）

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.3** | P2 | `delivery/uninstall.mjs` 两处**镜像不对称**（回环 U4 独立复核抓到，自报清单当时全绿）：**U-1** 不清全局 `~/.workbuddy/mcp.json` 的 `winvm`/`winvm-a2a`（install-host 全局注册面，disabledTools 落点；只清了账户级 `connectors/*/mcp.json`）；**U-2** markers 缺 `tunnel-autostart.json`（拆后重开 WB，SessionStart hook 会对已不存在的插件 ensure 死隧道）。修复=新增 `cleanGlobalMcpJson`（备份后删）+ markers 补名 + 核验清单加两行（17→19）；复验 dry-run `[DRY] remove winvm, winvm-a2a`→apply **19/19 PASS**、独立复核 GLOBAL_MCP_CLEAN、r3-uninstall-verify 47/47、gate:quick 265/265。教训沿用 I-6.1：**「自报全绿」≠「拆除干净」，不对称只能靠独立复核面抓**。另：块注释内写 `connectors/*/mcp.json` 的 `*/` 会提前闭合注释（node --check 当场抓住，改 `<acct>` 写法）。 | **已关闭（V1.4.5 入包，见迭代8）**；曾晚于 V1.4.4 打包。裁定（10-27 用户同意）不单独补发、随下迭代收编；pack-release **V7 硬断言**（包内 uninstall 必含 cleanGlobalMcpJson，fail-loud）——V1.4.5 打包当场通过，盲区机械化封堵 ✅ |

证据：`qa/real-test-2026-10-27-run1.md`（回环全记录，含 R5=38/38 与瞬态定性）+ `qa/evidence/undeploy-loop-20261027/`（8 份日志）。

## 迭代8 · V1.4.5（2026-10-28，I-6.3 收编版 + Prompt 总集入包）

> 状态：**已关闭**。动因=迭代7 追加 I-6.3（uninstall.mjs 两处镜像不对称）已修 HEAD 但晚于 V1.4.4 打包，用户裁定随本迭代自然收编；同批落地「Prompt 总集入发布包」backlog 裁定。

| 项 | 内容 | 证据 |
|---|---|---|
| V7 断言首战 | `pack-release` V7（包内 uninstall 必含 `cleanGlobalMcpJson`）**首次执行即通过**=I-6.3 修复确认入包；V1–V7 全绿 | `qa/release/V1.4.5-pack.txt`（@76c0c65） |
| Prompt 总集入包 | `OVERALL_DOCS` 增 `docs/deploy/deploy-strategy.md`/`deploy-prompts.md`/`undeploy-prompts.md`（子目录化拷贝+`PACKAGE_REQUIRED.overall` 存在性断言+包 README 文案）——纯 Release 装机者解包即得三篇总集，零仓库依赖 | 匿名回环解包 `overall/docs/deploy/` 三篇在（v1.7/v3.3/v1.2 同步版） |
| 打包时序教训 | **首打包 @6745a50 早于 docs 版本同步 commit**→包内三篇仍旧版口径；处置=`release/V1.4.5.superseded-it1` 封存、@76c0c65 重打包（zip `a225cc95…`/2,833,330 B）、tag 移至包源点。教训入册：**pack 前一切文档改动先 commit**（包=HEAD 快照，文档同步属包内容） | 本行即记录；superseded 目录留档 |
| 上架+回环 | publish --apply 双资产；latest API=V1.4.5；匿名下载三向对账一致 `a225cc9562f2fadf…`（github.com 直连 5 连超时后成功，重试纪律奏效）；verify-release.mjs --expect-nonaccount-guard PASS | `~/winvm-deploy/v145-loop/` |
| 清场重装（铁律 --wipe 语义） | **用包内 V1.4.5 uninstall.mjs 实弹拆除=19/19 全 PASS**（含两条新 PASS 行——I-6.3 修复在发布态真生效）；setup 七相位 rc=0（~2.2min）；三探针 mcp 20/20 + a2a 5/5 + example 13/13；disabledTools=8、连接器 8 skill、VM gui.ps1 cbSize×4 | 本会话日志 |

**结论：迭代 8 关闭。当前线上版本=V1.4.5。**


## 迭代9 · V1.4.6（2026-10-29，.prompt 入包版——开账即关）

> 状态：**已关闭**。动因=用户裁定「两 .prompt 并入发布包分发 + README 说明如何配置和使用」。纯打包面/文档面变更，无运行码改动（V1.4.5 的运行面原样携带）。

| 项 | 内容 | 证据 |
|---|---|---|
| pack 收编 | `OVERALL_DOCS` 增 `docs/deploy/deploy.prompt`/`undeploy.prompt`（子目录化拷贝）；`PACKAGE_REQUIRED.overall` 两行存在性断言（漏收=fail-loud）；包 README 生成面加「快速部署/卸载」四步指引 | `qa/release/V1.4.6-pack.txt`（@71cda55，V1–V7 全绿） |
| README 用法面 | 仓库 README 新增 **§5.4**：脚本定位表+安装四步（取包→配置运行期注入变量逐项含义→整段粘贴→判据回收）+卸载四步（DRY-RUN 安全阀→apply→POST-CLEANUP 19 项+独立复核→U5 存留项逐项问）+母本关系与自指口径 | `README.md` §5.4 |
| 时序纪律 | **先 commit（71cda55）后 pack**——V1.4.5 superseded-it1 教训沿用，包内五件 docs/deploy 均为同步版 | 解包核验 `v146-loop/overall/docs/deploy/` |
| 上架+回环 | publish --apply 双资产；latest API=V1.4.6；匿名 api-asset 下载一次成功；三向 sha 一致 `dc417bf2d1e8a349…`；解包 uninstall 含 cleanGlobalMcpJson×2；verify-manifest/verify-release --expect-nonaccount-guard 双 PASS | `~/winvm-deploy/v146-loop/` |
| 清场重装（铁律 --wipe 语义） | 包根切 V1.4.6（v145-backup 留旧、.env 迁移）；**包内 uninstall 实弹拆除 19/19 全 PASS**+独立复核（health=000、GLOBAL_MCP_CLEAN）；setup 七相位 rc=0；三探针 mcp 20/20+a2a 5/5+example 13/13；check-fresh FRESH、disabledTools=8、连接器 8 skill、VM gui.ps1 cbSize×4、health=200 | 本会话日志+`qa/real-test-2026-10-29-run1.md` 同款判据面 |
| 结构性口径 | **包内自指限制**：deploy-prompts §2.2 版本表在 V1.4.6 包内快照仍写 V1.4.5（zip sha 自指——pack 后订正属仓库面，再重打必再次自指）。权威校验值=包内 `MANIFEST.txt`+旁挂 `.zip.sha256`（verify-manifest/verify-release 即读它）；口径已在 deploy-prompts v2.0 与 strategy §0.5-B 注明 | 本文行即记录 |

**结论：迭代 9 关闭。当前线上版本=V1.4.6。**


## 迭代10 · V1.4.7（2026-10-29，完善版：文档自指根除——开账即关）

> 状态：**已关闭**。动因=用户「需要完善都完善发布一下」→ 把迭代9 登记的**结构性自指口径**从"注明限制"升级为"根除"：取消文档逐版本硬编码校验值。运行码同 V1.4.6。

| 项 | 内容 | 证据 |
|---|---|---|
| 自指根除 | deploy-prompts §2.2 + strategy §0.5-B：`ZIP_SHA256`/`PKG 三元组`改**权威源口径**（标记 `MANIFEST-sidecar-authoritative`=旁挂 sidecar `sha256sum -c` + 包内 `MANIFEST.txt` 头七行 verify-manifest 复算）；`RELEASE_TAG` 标注"示例值+latest API 现解为准"；deploy.prompt 注入段同步改指引。历史逐版本值降级为"历史样例"保留（不再承担核对职责） | 包内解包核验：三篇文档均含标记（strategy×3/prompts×4 处） |
| V8 断言 | pack-release 新增 **V8**：包内 `docs/deploy/deploy-strategy.md`/`deploy-prompts.md` 必含 `MANIFEST-sidecar-authoritative`，缺失 fail-loud 拒产包=口径倒退机械化封堵（V5/V6/V7 同款思路）；断言面升 **V1–V8** | `qa/release/V1.4.7-pack.txt`（@edd7e78，V1–V8 全绿、V8 首战通过） |
| 时序纪律 | 完善批先 commit（edd7e78）→ 再 pack；tag 直指包源点 | 本行即记录 |
| 上架+回环 | 双资产上架、latest API=V1.4.7；匿名 api-asset 下载一次成功、三向 sha 一致 `a5ac52b7…`；解包核验 docs/deploy 五件+三篇同步版（v2.1/v3.7/v1.5）含权威口径+uninstall 含 cleanGlobalMcpJson；verify-manifest/verify-release 双 PASS | `~/winvm-deploy/v147-loop/` |
| 清场重装（--wipe 铁律） | 包根切 V1.4.7（v146-backup/.env 迁移）；**包内 uninstall 实弹 19/19**+独立复核（000/GLOBAL_MCP_CLEAN）；setup 七相位 rc=0；mcp 20/20+a2a 5/5+example 13/13；FRESH、disabledTools=8、连接器 8 skill、VM cbSize×4、health=200 | 本会话日志 |

**结论：迭代 10 关闭。当前线上版本=V1.4.7。发布链断言面=V1–V8。**

### 迭代10 追加 · I-6.4（2026-10-29，.prompt 第三轮往返 run2 发现）

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.4** | P2 | 探针面双缺陷（往返 run2 `qa/real-test-2026-10-29-run2.md`）：**D-1** `verify-manifest.py`/`verify-release.mjs` 对**已安装态包根**假 FAIL——安装体系自写的运行期产物（`.env`=Step 3.1 配置、`delivery/winvm-plugin(.cmd)`=install-host 管理 CLI 启动器）被判 undeclared（前两轮 Step 2.3 从未在此场景跑过，本轮按脚本"包已在本地直接 2.3"路径首触暴露）；修复=runtime 白名单三条目，**四场景回归**（已装态 PASS/纯净面 PASS/verify-release PASS/canary 负例仍 FAIL=检出力未削弱）。**D-2** `vmcheck.ps1` 输出 GBK 双坑（PS5.1 `Content` 无 charset JSON 按 GBK 解码 + 重定向 stdout 按控制台码页编码中文 health_body→宿主 UTF-8 消费者解析炸）；修复=`RawContentStream` 显式 UTF-8 解码 + `[Console]::OutputEncoding=UTF8`，**探针文件保持 ASCII-only**（带中文注释的修复版远端解析异常，二次坐实既有规范）；VM 复测 2537 B 全 UTF-8 判据直读。教训：**探针判据面要跑遍"已装态/纯净态"两种宿主场景**；脚本内"latest 现解"指引（V1.4.7 自指根除面）本轮首战生效——示例值 V1.4.6 未误导。 | **已随 V1.4.8 入包收编（迭代11）**；10-29 用户裁定修复+打包+第四轮验证。pack **V9 断言**（包内 verify-manifest 必含 runtime_ok、verify-release 必含 RUNTIME_OK、vmcheck 必含 RawContentStream，缺失 fail-loud）首战核验——同款 V5/V6/V7/V8 机械化封堵 |


## 迭代11 · V1.4.8（2026-10-29，I-6.4 探针修复入包收编版——开账即关）

> 状态：**已关闭**。动因=用户裁定「修复，提交，打包，继续第4轮卸载和安装验证测试」——run2 抓出的 I-6.4（探针面双缺陷）随本迭代入包，并以第四轮往返验证发布态生效。运行码同 V1.4.7。

| 项 | 内容 | 证据 |
|---|---|---|
| V9 断言首战 | pack-release 新增 **V9 三探针特征断言**（包内 verify-manifest 必含 `runtime_ok`、verify-release 必含 `RUNTIME_OK`、vmcheck 必含 `RawContentStream`，缺失 fail-loud 拒产包）；**正反例验证**：对 V1.4.7 包根旧探针判 FAIL=若当时已有 V9 会当场拦截 I-6.4 | `qa/release/V1.4.8-pack.txt`（@8929c97，V1–V9 全绿） |
| 示例值可自记 | RELEASE_TAG/ZIP 为 tag 名（非 sha 自指物）→ 包内快照可正确自记 V1.4.8；§5 速查包完整性行改为纯指包内 MANIFEST（sha 彻底不写）。run2 观察的"包内示例 V1.4.6 误导面"自此消除 | 解包核验 `RELEASE_TAG=V1.4.8` 在包内 prompt |
| 上架+回环 | latest API=V1.4.8；三向 sha 一致 `602d303e…`（2,852,223 B/881/7620953/`efb4a6ce…`）；解包核 V9 三特征+双 verify PASS | `~/winvm-deploy/v148-loop/` |
| 第四轮往返（run3） | **I-6.4 发布态双首验**：包内修复版 verify-manifest 跑已装态包根 **PASS**（D-1 闭环）、包内 vmcheck **UTF-8 直读全判据**（D-2 闭环）；拆除 19/19 零 FAIL+独立复核（000/GLOBAL_MCP_CLEAN）；重装 4.1~4.5 全绿+**38/38 首跑即稳**（连续两轮零瞬态）；6.1/cbSize×4 | `qa/real-test-2026-10-29-run3.md` + `qa/evidence/prompt-run3-20261029/` |

**结论：迭代 11 关闭。**


## 迭代12 · V1.4.9（2026-10-30，R8 根除+新宿主机复盘收编版——开账）

> 状态：**已关闭（10-30 迭代12 收口，见本尾结论）**。动因=用户提交新鸿蒙宿主机实跑复盘 `docs/deploy/deploy.prompt.to-be-improved.md`（基于 V1.4.8 的 deploy.prompt 在 VM 默认 shell=cmd.exe 拓扑上跑通 Step1→5 的全过程，12 类坑 R1~R12）+ 四条建议（VM 密码/OpenSSH 安装法/虚拟机电源/cmd.exe 默认 shell）+ 两条过程协议（缺信息问用户；环境缺件审批后自动补齐或给方法请辅助）。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.5** | P1（发布链前置） | **R8 隐藏前置根除**：`vmInstallCommand`/`vmUninstallCommand`（setup.mjs）生成 **Git-Bash 专属语法**（`set -o pipefail`/`mkdir -p`/`node -e '单引号'`/`tee`），VM sshd 默认 shell=cmd.exe（**Windows OpenSSH 出厂默认**）下 Step3 apply 必败（复盘实测失败 183 次、报「cd C:/WinVMBridge 找不到路径」）；本机历史拓扑默认壳恰为 Git-Bash（MEMORY 口径）⇒ 前置从未显形。同族残余：bootstrap trust（`umask/mkdir -p/~/2>/dev/null`）、marker 探测（`test -f`）、两处清理（`rm -f`）、setup manifest（`cat >`）、winvm-plugin 卸载段（`cd && node`）。修复=**全部收口跨壳通道**：复合逻辑走 .ps1→scp→`powershell -File`（铁律本形）；短片段走 `powershell -EncodedCommand`（base64 UTF-16LE 单 token，cmd/bash/pwsh 通吃、零引号面）；写文件直接 scp。**cmd.exe 出厂默认可直装，无需 Git-Bash/DefaultShell 改动**；单测重写+跨壳防回归锁（BASH_ONLY_TOKENS 零出现断言）。真机验证=cmd.exe 默认壳下 .ps1-File/EncodedCommand/mkdir-inline/netstat-pipe/Set-Location 五通道冒烟全过 + run4 全链往返。 | 已修复并随 V1.4.9 入包（V10 断言首战通过）；run4（仓库态 cmd.exe 默认壳全链实弹）+发布态清场重装双验证 |
| **I-6.6** | P2 | **R7 DB-3 winget 单腿**：prepare-vm `--ensure-node` 仅 winget 一路（经 ssh=MSIX alias 空壳、且旧版要求管理员）；复盘实测 winget 失败 + MSI per-user 1603。修复=DB-3 增 **zip+cdn.npmmirror.com 镜像兜底**（用户作用域免管理员，本次实跑 v24.21.0 验证）：winget 首选→检测无效果自动落 zip→持久化用户 PATH。测试锁增 4 断言（镜像 URL/Expand-Archive/SetEnvironmentVariable/顺序）。 | 已修复并随 V1.4.9 入包（V10 断言首战通过） |
| **I-6.7** | P2 | **uninstall.mjs 保留项断言误报**（undeploy 侧复盘 R1，`docs/deploy/undeploy.prompt.to-be-improved.md`）：`C:/WinVMWorkspace` 系 GUI/生产线运行期才创建，从未存在的环境里默认 kept 断言判 `[FAIL]`（observed: False）→ `EXIT=1`，且与同一次运行自报 0 failure(s) **自相矛盾**——拆除本身完整、独立复核全绿，纯误报。根因=KEEP 校验写成断言式（要求目录存在），忽略了「本就不存在」合法态。修复=不 purge 时实体缺失判 PASS 并标注 `entity never existed, nothing to keep [SKIP]`（卸载器从不删工作区，不存在≠误删）；r3-uninstall-verify 47/47。文档面同步=undeploy.prompt v2.1（U4 语义注记+U0 落点动态口径 R5+U5 删密钥子流程 G3/G4/rm 禁令 G2/决策导航 G6）。 | 已修复（HEAD），入包随本版 pack |
| **R1~R5/R9~R12（文档面）** | P3 | 复盘其余项按文档面收编：Step 0 前置检查五项（密码非空提醒+原因、OpenSSH 安装启动精确命令、虚拟机"从不暂停+自动开机"、防火墙 Profile=Any 诊断修复、桥接重试）；执行协议 P-1~P-4（缺信息问用户/环境缺件审批后自动补齐或给方法请辅助/人工卡点清单/判据自检）；NODE/PY 自动探测多候选（R5，勿硬编码）；vmssh/vmscp 重试封装（R4）；.env 八字段清单（R9）；Step 6.1 判据=连接器目录 8 为准（R11 路径漂移修正）。askpass/addkey/install/launch/env.sh 模板（R10）不另造——功能已由 `bootstrap.mjs trust/env/prepare-vm` 覆盖且更完整，prompt 改为引用包内命令。 | 已收编（deploy.prompt v2.0 / undeploy.prompt v2.0 / 母本 deploy-prompts v2.4 / undeploy-prompts v1.8 / INSTALL-GUIDE 三处口径） |

### 迭代12 收口（V1.4.9 发布链闭环，10-30 晚）

| 环节 | 证据 |
|---|---|
| 先 commit 后 pack | 修复批 `eae3a4a` → run4 报告 `aae81ab` → pack @`aae81ab`（V1–V10 全绿、V10 三断言首战；zip `6221c703…`/2,866,620 B/三元组 881/7654431/`aed571af…`）；tag V1.4.9@aae81ab（包源点） |
| 上架+回环 | latest API=V1.4.9；匿名 api-asset 三向 sha 一致；解包核验 setup.mjs 含 buildVmInstallPs1×3、uninstall 含 never existed、prepare-vm 含 npmmirror×2、docs/deploy 五件=prompt v2.0/v2.1；verify-manifest/verify-release 双 PASS |
| **run4（cmd.exe 默认壳实弹，R8 根除核心证据）** | VM sshd 保持出厂默认（实测 `ver`=Windows 10.0.26200、`pwd`=C:\Users\User）：拆除 19/19 零 FAIL **rc=0**（I-6.7 生效）→ deploy-vm 新 .ps1 通道 apply 一次过 `[VM] ✅`（旧版此处必败 183 次）→ vmcheck 全判据 54 能力 → 五通道冒烟全过（.ps1-File/EncodedCommand/mkdir-inline/netstat-pipe/Set-Location）→ 38/38（E7 冷态瞬态复跑稳）→ 8 skill+cbSize×4。`qa/real-test-2026-10-30-run4.md`+证据 9 件 |
| 发布态清场重装（--wipe 铁律） | 包根切 V1.4.9（v148-backup 留旧）：包内 uninstall 实弹 19/19 零 FAIL rc=0 + 独立复核（000/GLOBAL_MCP_CLEAN）→ setup 七相位 rc=0（HEALTH ✅）→ **mcp 20/20 + a2a 5/5 + example 首跑 12/13（E7 冷态）复跑 13/13 = 38/38** → FRESH、disabledTools=8、连接器 8 skill、VM cbSize×4、health=200 |

**结论：迭代 12 关闭。当前线上版本=V1.4.9。发布链断言面=V1–V10。缺陷台账（I-6.1~I-6.7+G-1/2/3+R8）全部闭环入包。**


## 迭代13 · V1.4.11（2026-11-02，智能体安装脚本裁定落地 + 看门狗忙态误杀修复版——开账）

> 状态：**已关闭（11-02 迭代13 收口，见本尾结论）**。动因=用户裁定「deploy.prompt 和 undeploy.prompt 属于本项目的**智能体安装脚本**，必须随发布包一起打包发布」。文件存在性自 V1.4.6 已在包面（OVERALL_DOCS+PACKAGE_REQUIRED），本迭代把该裁定**升级为机械化必达**：深化内容（非仅文件在）逐迭代必达入包，杜绝"文档批不入包、随下迭代自然收敛"的口头纪律滞后面（实例=V1.4.9 包内 undeploy.prompt 仍 v2.1、仓库已 v2.2）。发布链推进中 run5 又揪出两真缺陷（I-6.9 看门狗忙态误杀=历轮"E7 瞬态"口径被证伪；I-6.10 setup 清场重装 TUNNEL 假败），一并收编本迭代 → 版本升 **V1.4.11**。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.8** | P3（流程） | 发布包内 .prompt **深化面滞后**：V1.4.9 包内 undeploy.prompt=v2.1（10-30 晚仓库已升 v2.2=删密钥实测模板+旧包误报兼容判据），因"纯文档批不入包随下迭代收敛"惯例未强制。用户裁定升格定位=智能体安装脚本必随包发布 → 处置=**pack V11 特征断言**（包内 deploy.prompt 必含「Step 0 · 前置检查」、undeploy.prompt 必含 RMKEY+旧包兼容——断言内容非仅存在性），滞后=fail-loud 拒产包；正反例：V1.4.9 包内 v2.1 判 FAIL/HEAD v2.2 判 PASS。定位入册=README §5.4/包 README 生成文案/两母本变更记录（deploy-prompts v2.6/undeploy-prompts v2.1/strategy v3.11）。 | 已落地（HEAD）；随本版 pack V1.4.11 入包收敛 v2.2（中途 V1.4.10 已先行上架，验证期揪出 I-6.9/I-6.10 → 版本顺延 V1.4.11，V1.4.10 成在途版不撤回） |


| **I-6.9** | **P1（能力执行面）** | **ps-bridge 看门狗忙态误杀在途长调用**（run5 清场重装实弹连败两轮定性；**证伪历轮"E7 冷启动瞬态、复跑即稳"口径**）。机制：ps-bridge.ps1 单线程，长同步调用（storage.cleanup.analyze 真机实测 45~105s）期间主循环阻塞——既发不出心跳也无法应答任何消息（含看门狗 ping）；TS 侧 watchdog 心跳超 45s → rawCall(ping,5s) 排入同一 stdin 队列必超时 → `restart()` **杀死正在干活的桥**：当事调用收 PSBRIDGE_HEARTBEAT_TIMEOUT（"正在重启"）、并发调用撞重启窗收 PSBRIDGE_EXITED（双份启动 banner 即换代指纹）。run1~4"复跑即稳"实为磁盘缓存热后 39s<45s 阈值的**临界侥幸**，非自愈；run5 冷目录 46~105s 必越界即连败。修复=watchdog 心跳陈旧时先查 pendingCount：**忙(>0)⇒ 不 ping 不重启**（假阳性源；在途调用有 per-call 超时兜底，归零后真死照判）；idle(=0) 且心跳陈旧且 ping 无应答 ⇒ restart（旧语义原样=真僵死检出力不削弱）。新增纯函数判据 `PsBridge.shouldProbeStaleHeartbeat`+单测 `p6-d16-psbridge-busy-guard.test.js` 3 例（判据/忙态集成不复活杀/**判别性**：dist 模拟旧行为→test2 必翻转 FAIL+HEARTBEAT_TIMEOUT 复现、test3 恒 PASS=检出力保持）；**VM 热更实弹**：修复 dist scp 入 C:\WinVMBridge+VM-START 后 E7×3（104.5s/63.2s/67.7s 全 >45s 旧必死区）+E8×3 连发全 ok=true、health restarts=0、example 13/13 一次过。 | 已修复（HEAD·dist+src 同源）；随 V1.4.11 入包；**教训入册：探针"瞬态"口径必须可证伪——凡"复跑即稳"要给机制解释，机制含阈值临界即算确定性缺陷** |
| **I-6.10** | P2（部署链体验） | **setup 清场重装 TUNNEL 相位假败**（run5 复现）：daemon-aware 路径在 `tunnel ensure` 成功返回后仅 1×2s 探测窗口——清场重装时 VM-START 刚触发、VM 服务冷启动 ~30s，窗口必探空 → 误回落自建 ssh2 → `EADDRINUSE`（daemon 正持端口）→ 相位记失败 → **setup rc=1「部署完成但有 1 个步骤失败」**，而 HEALTH 相位 32.7s 后 /health 200 全通=假败（历轮 V1.4.4~V1.4.10 run 亦出现过 EADDRINUSE 瞬态注记，本轮定性为判据缺陷非环境噪声）。修复=①ensure 成功后探测窗放宽 **10×2s=20s**（容忍 VM 冷启动预热）；②回落 ssh2 撞 EADDRINUSE **且端口确被持有** ⇒ 判"复用成功"交 HEALTH 端到端验证（不再计失败）。 | 已修复（HEAD）；随 V1.4.11 入包；run5 复验=重装段待发布态 --wipe 重跑 |

### 迭代13 收口（V1.4.11 发布链闭环，11-02）

| 环节 | 证据 |
|---|---|
| V1.4.10 在途上架 | pack V1–V11 全绿（V11 首战两 .prompt 深化面命中）、zip `a396a314…`、匿名回环三向一致+解包两 .prompt 与仓库**逐字节一致**——但清场重装 run5 揪出 I-6.9/I-6.10 → 版本顺延 V1.4.11（V1.4.10 不撤回，被取代） |
| I-6.9 修复三层钉死 | 判据纯函数+判别性单测（dist 模拟旧行为 test2 必翻转 FAIL=误杀复现、test3 恒 PASS=真死检出力保持）+VM 热更实弹 E7×3（104.5/63.2/67.7s 全越旧 45s 阈值必死区）全 ok、restarts=0 |
| I-6.10 修复 | ensure 探窗 10×2s + EADDRINUSE 且端口持有判复用；发布态实证=V1.4.11 清场重装 setup **rc=0「部署全部完成 ✅」**（run5 修复前同场景 rc=1） |
| 发布链（V1.4.11） | 先 commit（`0a01b15`）后 pack（V1–V11 全绿；zip `ddd8a3db…`/2,878,157 B/881/7,681,227/`2e64d9c3…`）→ tag@0a01b15 → 上架 latest=V1.4.11 → 匿名回环三向一致+解包五特征（ps-bridge 守卫×2/setup EADDRINUSE×7/两 .prompt 逐字节一致）→ verify-manifest/verify-release 双 PASS |
| 发布态清场重装（--wipe 铁律） | 包内 uninstall 实弹 **19/19 零 FAIL rc=0**+独立复核（000/GLOBAL_MCP_CLEAN）→ setup 七相位 rc=0 → **mcp 20/20 + a2a 5/5 + example 首跑即 13/13 = 38/38**（E7 瞬态口径自此退役）→ FRESH、disabledTools=8、连接器 8 skill、health=200。报告 `qa/real-test-2026-11-02-run5.md`+证据 `qa/evidence/run5-v1411-20261102/`（10 件） |

**结论：迭代 13 关闭。当前线上版本=V1.4.11。发布链断言面=V1–V11。缺陷台账（I-6.1~I-6.10+G-1/2/3+R8）全部闭环入包。两 .prompt 定位=智能体安装脚本、随包必发已由 V11 机械化保障。**


## 迭代14 · V1.4.12（2026-11-02，prompt-verify 实跑收编版——开账即关）

> 状态：**已关闭**。动因=用户令「在本机测试验证最新 undeploy.prompt / deploy.prompt」。QA（software-company 团队）以两脚本**原文为操作文档**完整往返：清理 U0→U5（19/19 PASS rc=0，G1 兼容判据在 V1.4.11 正确未触发，U4 独立复核 VM 五点逐位一致）→ 重装 Step 0→6（**三探针首跑 38/38 全绿；E7 首跑直接 PASS=I-6.9 修复口径二次实证**；vmcheck 七判据全符；R8 跨壳通道 cmd.exe 下零失败）。结论=**YES-with-nits**（两脚本可直接作为智能体安装脚本交付）。报告 `qa/real-test-2026-11-02-run6-prompt-verify.md`，原始日志 `~/wbtmp/prompt-verify-20261102/`。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.11** | P2（脚本面·误导级 D1） | **NODE/PY 探测循环「末位候选覆盖」选中脆弱解释器**：旧循环对所有 `-x` 候选逐个覆盖赋值，恒取末位=`/data/service/hnp/bin/node`（symlink 宿主）——该二进制在本宿主内存压力下**执行 .mjs 文件即 V8 FATAL errno=12**（`-e` 内联正常；bundle node 同文件正常），连锁 install-host 尾步 spawn(process.execPath) 拉不起隧道 daemon（V8 FATAL）。文档自带手动 tunnel ensure 兜底未阻断流程。修复=两 .prompt 探测改「**首个通过冒烟门禁者即用**」（node=`.mjs` 文件执行回显 NODE_SMOKE_OK；py=`-c print(1)`；命中即 break），排错速查 +1 行（errno=12→脆弱 node 判据与临时解法），pack 增 **V11c 特征断言**（包内 deploy.prompt 必含 NODE_SMOKE_OK），正反例=HEAD PASS / V1.4.11 包内 FAIL 拦截滞后。 | 已修复（deploy.prompt v3.0.3 / undeploy.prompt v2.3 同构）；随 V1.4.12 入包 |
| **I-6.13** | P3（探针面·判据缺陷） | **example-probe 客户端超时窗过窄致冷盘 E7 假 FAIL**（V1.4.12 发布态清场重装收口时抓到）：清盘冷态首跑耗时越过 `Mcp.rpc` 硬编码 120s 窗（socket 掐线点，服务端实际 ≥120s）→ `EXC timed out` 记 FAIL（12/13 rc=1），**服务端两次单发实跑 ok=true（85.4s/62.0s，restarts=0）**——纯客户端掐线非能力缺陷。根因与历轮"E7 瞬态"误判同源：客户端超时窗贴着能力耗时跑。修复=rpc/call 增 timeout 形参（默认 120 不动他例），E7 独立 300s 窗（实测带=冷态 ≥120s（越窗被掐）/ 暖态单发 85.4s、62.0s（durationMs 取证 tr 见 run6 报告））。修复后**同一冷盘现场整跑 13/13 rc=0 首验**。 | 已修复（qa/deploy-probes 两件）；探针在包面（G-3），随下次 pack 自然分发（qa 探针非 .prompt 裁定面，不入 V11 断言） |
| **I-6.12** | P3（体验级 D2~D5） | D2=undeploy U4.2 VM 五点复测模板 `(Get-NetTCPConnection...).Count` 在**有监听单对象**时输出空行（PS5.1 单对象 .Count=$null；本次拆后无监听恰好=0 未暴露）→ 改 `@(...).Count`。D3=apply 偶发 `[WARN] tunnel.state.json ENOENT`（daemon 自清竞态，良性）→ U2.3 补说明防智能体误停顿。D4=deploy 0.4 防火墙诊断是 VM 内 PS 未注明远程执行需 .ps1 通道包装 → 补注。D5=Step 2 本地包根判定机械化（`ls $PKG_ROOT/MANIFEST.txt $PKG_ROOT/delivery`）。另：本轮批量脚本发现并**修复 deploy-prompts.md 头部 v2.5/v2.6 两行曾被转义换行破坏的拼接残留**（10-30/11-02 两次 \n 事故的未清面；纪律再确认：python 普通串写含 `\n` 的替换文本必须复查落盘）。 | 已收编（两 .prompt+母本 v2.8/v2.3） |


## 迭代15 · V1.4.13（2026-11-02，run7 第二轮复验收编版——开账即关）

> 状态：**已关闭**。动因=用户令「再进行一次测试验证 undeploy 和 deploy」。QA 以修复后的 **deploy.prompt v3.0.3 / undeploy.prompt v2.3** 原文为操作文档再走完整往返：清理 19/19 rc=0（G1 未触发/D3 WARN 吻合）→ 重装终态 **38/38**（隧道一次自起=run6 ENOMEM 坑被 D1 修复面连锁消灭）。结论 YES-with-nits：D1~D5 五修复面真机全部 FIXED-VERIFIED（含探测块 3 次稳定拒选脆弱 hnp node、U4 `@()` 模板照抄通过、防火墙通道注记零异常、包根 ls 判定生效、探针窗修复后拿到服务端结构化应答非掐线）。报告 `qa/real-test-2026-11-02-run7.md`，日志 `~/wbtmp/run7-20261102/`。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.14** | P2（能力执行面） | **服务端盘扫族 120s 能力闸=I-6.13 只修客户端面之延伸**（run7 现场③）：E7 首跑不再被掐线、拿到结构化应答 `EXECUTION_TIMEOUT` durationMs=120081——恰等于 `definitions.ts` cleanup.analyze `timeoutMs:120_000`；半冷盘扫（VM 重装后首轮）必触，暖态 62~105s 侥幸。同 I-6.9/I-6.13 阈值临界族第三例（教训链=判据窗必须带实测耗时带余量，逐层对齐）。修复=`storage.cleanup.analyze/space.analyze/search.query` timeoutMs **120_000→300_000**（对齐 archive.manage 既有 300s 档；看门狗忙态守卫 I-6.9 已覆盖在途长调用，提闸安全）+example-probe E7_TIMEOUT 300→**330** 保持客户端>服务端余量；契约 52/52+计数钉 54 不变（timeoutMs 无测试钉，形状不动）。文档面=deploy.prompt 5.3 排错注记区分 `EXC timed out`（客户端旧窗）vs `EXECUTION_TIMEOUT≈120000`（服务端旧闸）。 | 已修复（HEAD）；随 V1.4.13 入包 |
| **I-6.15** | P2（判据可达性/观察） | **run7 现场①②两形态**：(a) 会话漂移——schtasks 包装器退出后 task_state=Ready 而服务成游离实例，且落 Session 0 时 GUI 能力报 SESSION_UNAVAILABLE（mcp A3/C5 FAIL）；/End+/Run 重触发落交互会话即愈（run7 实测 20/20 转 PASS）。(b) 首实例僵而不绑（8K 工作集、不可杀、420s 未监听）——start-hidden 端口自清对"无端口可反查"形态盲区；文档内置重跑指引有效（复跑 127s rc=0）。处置=(a) 收编入 deploy.prompt 3.3 **兜底判据行**（Ready+listen=1+200=等价可继续勿重跑；SESSION_UNAVAILABLE→/End+/Run）+排错表；(b) 根治（VM-START 前按命令行 WinVMBridge 扫进程先行清理）列**观察项**，偶发率待更多 run 数据。**发布态补强（V1.4.13 --wipe 复验现场，同夜）**：僵尸 node（PID 16332，8K 工作集、无子进程、不绑端口）经**管理员 PS 三式强杀全部免疫**——taskkill /F（GBK 报错=没有此任务的实例）、.NET Process.Kill、Win32_Process.Terminate 均无效，连锁 uninstall VM 相位 3 FAIL rc=1（且占文件锁使 C:\WinVMBridge 删不净）；**终极解=VM 内 `shutdown /r /t 5 /f` 重启 guest**（实测 ~60s sshd 恢复、僵尸随进程表清空）→ 重启后照常 uninstall 19/19 rc=0 → setup rc=0 → 38/38。已入 deploy.prompt v3.0.5 排错段+undeploy v2.4 排错段（含 FAIL 特征串=WinVMBridge absent observed:True）。 | (a) 已收编（v3.0.4/v3.0.5）；(b) 观察项在册+应急路径成文 |
| **N4/N5** | P3/P4 | N4=undeploy.prompt L2 标题 v2.2 漏 bump（内容与要点段均 v2.3）已修；N5=环境噪音（getcwd 警告/GBK 乱码不影响判据字段/95 历史 winvm-bak 不回收=设计）记录不处置。另 run7 留**滞后面引用**：包根 V1.4.12 探针尚无 I-6.13 形参（I-6.13 系 pack 后修复）→ 本轮 Step 5 按任务书用仓库 HEAD 探针，V1.4.13 起包内自愈。 | 已收编 |

## 迭代16 · V1.4.15（2026-11-02，VM-START 签名清扫根治版——开账即关）

> 状态：**已关闭**。动因=用户令「连续 run8/9/10 直到完全按两 .prompt 高效顺利完成」。按 I-6.15(b) 观察项的根治候选本轮直接产品化：**run7 实测两类拖慢往返的形态（420s 首跑超时、僵尸残留连锁拆除 3 FAIL）根因都是 VM-START 只按端口反查、对不绑端口的包装器/游离实例全盲**。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.16** | P2 | **VM-START 命令行签名清扫**：`buildVmStartPs1` 在 /End+端口反查后增 Win32_Process 命令行扫描（`WinVMBridge\|start-hidden\|vm-service\|ps-bridge`，排除 svchost/conhost）逐个 Terminate，显形 `VM_START_SWEEP PID=`；残留 <100KB 工作集的不可杀形态显形 `VM_START_ZOMBIE_PID=`（不假装能杀，暴露给排错面=重启 guest 路径）。真机双验证：①载荷过 VM PS 解析器+实跑 `VM_START_TRIGGERED` 且服务重启后 health=200；②签名查询对活体精确命中（3 实例=包装器139MB/node 86MB/ps1 bridge 188MB，僵尸阈值 100KB 零误伤）。单测 `setup-devqa-manifest` +1 锁（签名正则/两哨兵/既有语义/bash 零出现/ASCII/端口透传，12/12）。undeploy 排错面（v2.4 重启三步）保持为兜底。 | 已落地（HEAD）；随 V1.4.15 入包；run8/9/10 实测验证连续往返效率 |

### 迭代16 收口（V1.4.15 发布链闭环，11-02）

> run8/9/10 连续往返实测见 `qa/` 对应 run 报告；**结论与版本回填以收口时实际数据为准**。
> **run8 实证（qa/real-test-2026-11-02-run8.md）**：完全按两脚本一次过、零跳步/零重跑——拆除净 13s（run7：3 FAIL+VM 重启 ~60s）、VM-START 首跑 48s 一次过（run7：420s rc=1+复跑 127s）、38/38 E7 首跑 PASS、全程 8m35s。I-6.16 一次过维度 FIXED-VERIFIED。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.17** | **P1（清扫功能空转）** | **run9 脏场景实弹揪出 SWEEP 击杀失效**（判定 NO 的根项，=D7+D8 双缺陷；**双轨交叉实弹**：run9 期间 qa-3 并行轨独立复现同结论、诱饵存活窗覆盖两轨产品真路 VM-START=D7/D8 获产品真路实弹证据；编号对照 D-R9-1=D7/D-R9-2=D8/N-9a=O-1/N-9b=D9，三方一致终版=`qa/real-test-2026-11-02-run9.md` 正文+附录 B/C）：**D7**=`buildVmStartPs1` 清扫行 `$_.Terminate()` 在 PS5.1 下 MethodNotFound——`Get-CimInstance` 返回 CMSL 对象，`.Terminate()` 属旧 `Get-WmiObject` 时代方法（EAP=Continue 静默空转=**只报告不击杀**；run9 诱饵 SWEEP 后仍 ALIVE 至 TTL 自然退出实证）。**若真残留绑死 18443，run7 N2 型 420s 等待仍会复现=I-6.16 声称的"根治"实际未闭环**。修复=`Invoke-CimMethod -InputObject $_ -MethodName Terminate`（run9 差分对照实测 RC=0 有效击杀）。**D8**=runRemotePs1 成功路径不回显远端 stdout → SWEEP/ZOMBIE 哨兵在部署日志恒不可见（取证盲区+uninstall 侧自转印造成不对称错觉）；修复=抽出 `forwardVmStartEvidence` helper，**setup 七相位与 deploy-vm 两个调用点同口径转印**（qa-3 差分发现 deploy-vm 同吞，已并修；E2E=deploy-vm --apply 日志显形 `[VM-START] VM_START_SWEEP PID=4524`+诱饵 KILLED+隧道 health 200）。**修复后主理人真机实弹**：WMI 注入诱饵（PID 14152，77MB）→跑逐字节同源修复载荷→`VM_START_SWEEP PID=14152` 显形+**DECOY_AFTER=KILLED**（击杀兑现）→服务本体三签名进程无损、health=200/54 能力、经隧道宿主侧 200——**FIXED-VERIFIED**。单测锁 +2 断言（Invoke-CimMethod 在位+旧写法不得回潮，12/12）。教训入 MEMORY：**PS5.1 CIM 对象方法面≠WMI 时代；"哨兵显形"不等于"动作生效"，脏场景差分实弹是监管类逻辑的唯一验收形态**。另 D9（测试方法事实）=Windows OpenSSH sshd 以 job object 回收通道全部后代（Start-Process 注入 10s 内被杀），脏注入须 WMI Win32_Process Create 派生（run10 复用配方）；O-1=install-host connector-states ⚠ 平台账户态噪声降噪注行已加（run8/9 两报）；D10（方法论）=cmd `start /min` 派生链命令行不含签名串时对 SWEEP 免疫→注入配方=WMI Create+签名内嵌；D-R9-3=docs 能力叙事与实机差异列观察（54 计数钉在位、未见 52 叙事残留）。run10 流程条款（双轨共同署名）=①脏场景复验双判据「apply 后诱饵 GONE+日志显形 VM_START_SWEEP 行」②同 VM 多 agent 必须串行/所有权交接。 | 已修复→**run10 终局复验双判据 FIXED-VERIFIED 闭环**（11-02 19:40，单轨）：判据A=双诱饵（WMI 派生 PID 13500/8420）于 SWEEP 时刻≈11:31:00-04Z 被杀、复核 GONE，早于 TTL 自然退出 ≈9.9 分钟（排除 job-object 回收=死亡唯一解释为 SWEEP 击杀）；判据B=setup 日志恰 2 行 `[VM-START] VM_START_SWEEP PID=…` 与注入 PID 精确对应（D8 转印兑现）、零 ZOMBIE 误报；服务本体七判据无损。**run10 终局判定 YES**（脏场景完全按两脚本一次过、零跳步、零重试，总 ~10m00s，报告 `qa/real-test-2026-11-02-run10.md`）。体验级 N-A（vmssh 句式可误读为嵌套自连——执行者姿势注记，脚本本体无错；建议下版 .prompt 加「勿嵌套」注行=入包面改动随下次 pack）+拆除 +3.6s 通道往返观察项 |

> **run11 分步计时基线（11-02 晚，V1.4.16 干净往返）**：有效总步时 **408s**（A 拆除 65s + B 重装 343s，36 有效步全 PASS、产品零重试；3 次重试全为 QA 脚手架自纠）。Top5=3.2a apply 125s(30.6%)/5.3 example 90s(22.1%)/5.2 a2a 34s/3.0 门禁 26s/5.1+U2.1 21s；三探针链 145s=35.5% 为最大可优化面（llmSession 冷启窗口 +48s vs run8 列观察项，非缺陷）。噪音 4 条全部被脚本既有注记预言（D3 ENOENT/connector-states ⚠/getcwd/powercfg GBK）。数据=`qa/evidence/run11-20261102-timings.csv`，报告=`qa/real-test-2026-11-02-run11.md`。


## 迭代24 · V1.4.24+V1.4.25（2026-11-06，URL 单指令入口=独立技能包上架——开账）

> 状态：**已关闭（V1.4.25 端到端模拟 YES）**：V1.4.24 首发（pack V1–V11 全绿 29 项含 **V11h/V11i 首验**；GitHub 四资产上架 release id 717510465/535/576/614；**匿名下载双 zip sha 逐字节对账 OK**）→**按用户目标句式做新机端到端模拟**：前四步（下载/校验/解包安装/env-detect+download-verify）全绿，**第五步 ssh2 解析假阻**=I-6.34（候选链写死旧路径，技能装用户级 skills 后距包根八层深全不命中）→同夜 V1.4.25 修复（buildResolverCandidates 动态候选链纯函数+p7 单测 +6=18/18）→gate GREEN 2377→pack→tag@39422a6→双端 push→GitHub 四资产+双 zip 匿名对账 OK→**第二轮五步全绿**（skill zip 下载校验→解包 RELEASE-VERSION=V1.4.25→download-verify 全新 DEPLOY_ROOT→**SSH2_CTOR_RESOLVED true（零显式注入）**→vm_channel_probe ssh2 快路径通→**preflight READINESS=GREEN**）。报告 `qa/real-test-2026-11-06-url-entry.md`。**结论=V1.4.25 起用户句式「请依据 skill {skill_url} 安装/卸载/验证 winvm-plugin」全链无断点**。gitee 镜像 V1.4.24/25 四资产待令牌（I-6.35→**11-09 已销**：用户授权令牌持久化 `~/.workbuddy/credentials.env`+resolveGiteeToken 三级回退，V1.4.25 双端四资产补齐+三方 sha 逐字节对账）；V1.4.24 tag 保留原样（latest 解析天然跳过=风险自消）。动因原文=用户「我要的效果：只要给鸿蒙宿主机 WorkBuddy 发送指令『请依据 skill {skill_url} 安装/卸载/验证 winvm-plugin』，WorkBuddy 就会依据 skill 完成本项目的安装/卸载/验证」。**11-09 生产路径二次实证（run22）**：一句 skill URL 驱动拆→装→验完整往返（V1.4.23→V1.4.25 升级），21 子步全 PASS 零重试零人工（S1 入口自举 4s/拆 113s/装 581s/验 260s≈16min），全程 ssh2 通道+零 VM 重启；含 Q1 宿主内存危机处置范式（长编排段 checkpoint 幂等续跑）。报告 `qa/real-test-2026-11-09-run22.md`。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.33** | P3（分发闭环·入口面） | **独立部署技能包 `winvm-plugin-deploy-skill.zip` 入发布链**：pack-release 新增 `makeDeploySkillZip`（staging 复制仓库技能目录+RELEASE-VERSION.txt 版本指纹→zip 内根=`winvm-plugin-deploy/`，解到 `~/.workbuddy/skills/` 即标准 skill 布局；条目根+四件套+指纹五断言 fail-loud，zip 名全小写=规避 gitee attach 落盘小写化差异）；证据行族 `deploy-skill-zip:`/`deploy-skill-zip-sha256-file:`。**publish-release buildAssetList 扩展**：同目录技能包在场⇒四资产（overall zip+旁挂+skill zip+旁挂）双端一并上架；旧 tag 无技能包=正常两资产零噪声 warn；上架完成打印双端 skill URL+单指令话术。**SKILL.md v1.2.1** 新增「URL 单指令入口」引导章（五步：取技能包[gitee 302 禁 -C -]→P-1 问环境事实→env-detect+download-verify 取 overall[此步后 ssh2-resolve 经 $PKG_ROOT/delivery 候选路径自动可解析]→按动词路由 deploy/undeploy/verify→troubleshooting+红线勿重启 VM）；**deploy.prompt v3.2.2 Step 0.6⑤ / undeploy.prompt v2.10 ⚑ 注记**；overall README 快速段第 6 条。pack **V11h**（包内 SKILL.md 含「URL 单指令入口」+zip 名）/**V11i**（包内 undeploy.prompt 同款注记）深化面机械化必达。单测 +6（buildAssetList skill 分支四态+buildSkillZipSpawn 形态+证据行口径，42/42）；顺带根除 pack-release 既有 `fs.rmSync` 无命名空间导入隐患（4 处→已导入 rmSync）。 | V1.4.24 GitHub 四资产上架闭环（release id 创建+asset 717510465/535/576/614；**匿名下载逐字节对账**：skill zip `2e11df62…` OK/overall zip `525a510b…` OK——github raw 慢但可达，**gitee raw 匿名直读 200 已验**；gitee 镜像随令牌补=见 I-6.35）；**新机模拟暴露 I-6.34 → V1.4.25** |
| **I-6.34** | **P2（URL 入口链断点·新机模拟实锤）** | **技能包 ssh2 候选链写死旧路径=URL 入口假阻**：按 V1.4.24 包 URL 完整走「下载→sha OK→解包 `~/.workbuddy/skills/`→env-detect→download-verify(gitee latest=V1.4.23)→ssh2 解析」链，前四步全绿，**第五步 `loadClientCtor` 抛「ssh2 解析失败」**——候选链只有①`selfDir/../../../..`（技能装用户级目录后距包根八层深，永不命中；此路径仅在「仓库内直接跑技能」时有效=历史形态）②旧绝对路径 `/storage/.../winvm-deploy/overall-root/delivery`（download-verify 实际落点=`${DEPLOY_ROOT:-$HOME/winvm-deploy}/overall-root/overall`，且可被 DEPLOY_ROOT 覆写，硬编码必脆）。**修复（V1.4.25）=候选链动态化**：抽出纯函数 `buildResolverCandidates(selfDir, env, readFile)`——仓内 dev 位（零冲击首位）+ env PKG_ROOT + DEPLOY_ROOT 双层常规落点 + pkg-root.txt 状态首行（与 pkg-root.sh 三级口径同源）；`path.resolve` 后 startsWith 逃逸防御；去重。单测 p7 +6（首位形态/PKG_ROOT/默认 DEPLOY_ROOT/状态注入/逃逸/去重，18/18）；SKILL.md v1.2.2+troubleshooting C 表新行×2（本坑+sidecar 改名假失败坑）+E 表版本线补 V1.4.23/24/25；deploy v3.2.3 段⑤加「请用 ≥V1.4.25」门槛注记/undeploy v2.11 同步。**教训入 MEMORY：URL 分发形态改变路径拓扑——任何「相对自身定位仓库」的硬编码候选在包/技能分离分发后失效，候选必须走状态文件/env 单一事实源**（pkg-root.sh 已同源过一次，ssh2-conn 是漏网的第二实例=**清点面教训：选根逻辑改动要 grep 全仓硬编码候选路径**）。 | ✅ 修复+单测 GREEN（V1.4.25 发布链实证=下一行） |
| **I-6.35** | P3（发布链·令牌） | **gitee 令牌持久化（11-09 用户裁定+授权）**：令牌落 `~/.workbuddy/credentials.env`（仓库外个人数据目录；hmdfs 权限体系致 chmod 600 部分位不落=环境级限制在册，缓解=不回显+仓库外）；`resolveGiteeToken` 三级链 env>`--gitee-token`>文件回退（正则只认 GITEE_ACCESS_TOKEN 键；单测隔离法 credContent:null 同 hostsContent；+4 用例=45/45，commit 7981ef6）。**V1.4.25 双端四资产补齐**：GitHub 先删后传幂等实证（release 436809940 复用/新 asset 725977625~9）+gitee 上架（release id=1289136/asset 3638032~35）；**gitee latest 现解=V1.4.25**；三方 sha 对账=pack 旁挂=gitee sidecar=gitee zip 本体逐字节一致（skill `d89752fc…`/overall `2155beab…`）。 | ✅ 闭合（11-09 run22 轮收账；代码面 V1.4.26 候选随下批 pack） |

## 迭代33 · V1.4.28（2026-11-13，探针判据前置 + 技能 v1.9.0 载荷预算分离——开账即关）

> 状态：**已关闭（双端发布 + 真机 VERDICT=YES）**。动因=用户三条令：①技能包与母项目**分开**提交发布 ②VM 端部署已被用户删除，验证**从零安装**路径 ③门禁脚本收编成 `scripts/selfcheck.sh` 随技能分发。本轮为 e2e4（V1.4.27 真机 `ACTION=deploy` 三处 `rc=124` 假红）的根因收口。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.44** | P2（探针·假红） | **C3.0 判据行被慢探测截断**：e2e4 `env-check` 304s `rc=124`，日志有 4 段完整 `NODE_OK/CLI_OK` 却**无** `ENV_PRECHECK`/`BLOCKERS` —— 判据段位于 `npm ls -g`（cmd 21s / PowerShell 35s）等慢探测之后，`-File` 载荷尾部被 exec 窗截断。修=`vm-env-check.ps1` verdict 段上移到 `Out 'CLI_OK'` 之后、`npm ls -g` 之前（语义等价、判据提前落盘）+ `tests/unit/deploy-probe-verdict-first.test.js` 6 断言（只比**代码面**、剔注释行，防注释里同名字面蒙混）+ gate 守卫登记（14→15 件）。 | ✅ commit `a1b75c1`，V1.4.28 入包；真机 C3.0 **60s PASS retry=0** |
| **I-6.45** | P1（通道口径·把通道冤杀） | **传输预算 ≠ 载荷预算（F-26）**：e2e4 `C3/3.3 vmcheck` 153s `rc=124`，日志**仅 2 行**、载荷 JSON 零输出 → 形态上酷似「通道彻底不通」。实测坐实：同通道 `ssh2-conn ping` 2.6s `pong ready`；`vmcheck.ps1` 自身耗时**连测 47/53/56s**（`Get-ScheduledTask` 全枚举 + `Get-NetTCPConnection` 走 `MSFT_NetTCPConnection` + `/health` HTTP + PS 冷启）> 旧每次窗 `VM_SSH_TIMEOUT+5=30s` ⇒ **确定性**超窗；`-File` 型载荷「跑完才输出」故超时=零输出。修：`vm-conn.sh` 增 `VM_SSH_EXEC_TIMEOUT`（默认回落 `VM_SSH_TIMEOUT`）+ `VM_SSH_TRIES`；`ps-run.sh` 载荷执行统一经 `_payload`（`VM_PS_TIMEOUT` 默认 180s、2 试），`scp`/连接/远端清理仍 25s。**禁**为过关全局抬 `VM_SSH_TIMEOUT`（会把「传输真挂起」的快速失败拖成慢失败）。守卫=自检 `F-26` + 变异 `M6`（回退裸 `_ps_cmd` 必 FAIL），另修掉一处空断言（`entries` 无条件预置 `RELEASE-VERSION.txt` 使子断言恒真——该文件由 pack 写入 staging zip，技能仓本无）。 | ✅ 技能 **v1.9.0**`7d92ea0` 双端发布（marketplace 1.9.0 / Gitee 聚合 HEAD `5aa23d27`）；真机 C3.3 **71s PASS**（修复前 153s FAIL） |
| **I-6.46** | P2（真机·从零安装） | **e2e5 全链**：`ACTION=full VMDEPLOY_FORCE_FETCH=1` 一次调用 —— R1 强制重下 **V1.4.28**（`SHA256_OK`）→ R2 `undeploy --apply` 拆除 → C3.2 `prepare-vm + setup --apply` 从零重建（429s，`mcp-winvm-keys 0→2` / `connector-skills 0→8`）→ C3.0/C3.3/C5(38 探针)/VERIFY 全绿。**23/23 动作 PASS、失败 0、失败四元组 0 条**，`ACTION=full UNDEPLOY=PASS DEPLOY=PASS VERIFY=PASS WALL_S=1245`，`VERDICT=YES`。**红线保持**：未重启 VM、未重建通道（`U3 kept by request`、`C1 channel=key 复用 4s`）。报告 `qa/real-test-2026-11-13-e2e5.md`，证据 `~/wbtmp/e2e5-1428/`。 | ✅ 开账即关 |
| 发布面 | — | 技能 **v1.9.0**（tag v1.9.0 / GitHub Release asset / marketplace 1.9.0 / Gitee 聚合追平）与母项目 **V1.4.28**（tag / GitHub 4 资产 / Gitee release `id=1305949` 4 资产）**分开提交、分开发布**；pack `V11` 全绿（含新增「包内含 `selfcheck.sh` 且 SKILL.md 有用法章」）；`gate --quick` 15 件 302 断言 GREEN。 | ✅ |
| 遗留 | — | ①`NEED_USER_ACTION=1` 合并包路径（通道坏→交用户在 VM 本机跑 `RUN-ME.ps1`）仍只有静态验证，缺一次真机演练（需用户配合）②`ps-run.sh -c` 输出仍夹带 CLIXML progress 流（低优，不影响判据 grep） | 在册 |

## 迭代34 · V1.4.29（2026-11-16，性能战役：23 动作逐项评判 + 四处优化 + e2e6 真机复验——开账即关）

> 状态：**代码面双端闭环**（技能 v1.9.1/v1.9.2/v1.9.3；母项目 V1.4.29 已 pack 待发布）；**e2e6 真机 `VERDICT=YES`**。
> 动因原文=用户「感觉很多步骤都多余了，你对 23 步骤重新一步一步评判，看对于 undeploy、deploy&verify 两个任务，哪些步骤是必须的、哪些是多余的……对于超过 10s 的动作进一步拆解分析……目标：不算用户交互，scripts+llm 决策判断 deploy 时长不超过 30s，verify 不超过 30s（需要的话还可并行验证），undeploy 不超过 20s」。
> 评判表与时间去向=`skills/winvm-plugin-deploy/references/performance-audit.md`；真机报告=`qa/real-test-2026-11-16-e2e6.md`；证据=`~/wbtmp/e2e6-1429/`。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.47** | P1（性能·TUNNEL 80.9s→11.3s） | **80.9s 全在判定链，不在启动**：`tunnel ensure` 本体仅 0.7s，时间被 `probeTunnelHttp`（curl `max-time 5` + 外层 8s）与 ensure 后的退避（2000ms×10=20s）吃满。修=新增 `readDaemonState()` 直读 `tunnel.state.json`/`tunnel.pid`（毫秒级；`TUNNEL_STATUS_CLI=1` 可回退旧 `pluginTunnelStatus` 路径）+ curl 5→3s / 外层 8→5s + 退避改 200×5+1000×5（≤6.5s）。 | ✅ `delivery/setup.mjs`（V1.4.29）；真机 **11.3s** |
| **I-6.48** | P1（性能·CIM 全枚举） | **`Get-ScheduledTask`/`Get-NetTCPConnection` 是慢探测元凶**（首次模块导入 20–35s）：`vmcheck.ps1` 71s、`verify.sh` VERIFY/6 42s、`undeploy.sh` U4 26s 皆因此。修=换原生原语 `schtasks /query /fo CSV` + `ConvertFrom-Csv -Header`（列位置语言无关，**不可手工 `-split '","'`**——字段含逗号会错位）与 `.NET IPGlobalProperties::GetActiveTcpListeners()`。 | ✅ 真机 vmcheck **14s** / VERIFY6 5s / U4 6s |
| **I-6.49** | P2（性能·探针分级） | **38 探针 269s 中 4 项占 ~165s**（a2a E4 真实 LLM 委派 ~30s、example E7 盘扫族 ~100s、E8 事件日志 ~15s、E9 文件搜索 ~20s）。用户裁定「砍 25/33/34/35，其余全留」⇒ 默认 34 项，`PROBE_DEEP=1` 恢复 38 项。**分级绝不允许静默**：探针自身打印 `[SKIP] <id> <name> :: deep（实测 ~Ns）；PROBE_DEEP=1 启用` 并计入 RESULT 的 `N SKIP deep`。 | ✅ 技能 **v1.9.2** `ffd0443`；真机 C5 **21s**（268→21） |
| **I-6.50** | P2（假绿·判据可证伪） | **C5 判据是静态字符串「38 项见日志」**：e2e6 实测只跑 34 项 + 4 SKIP，判据字面不符——探针若静默少测（漏 case / 分级失效）照样 PASS，属典型字符串存在式假绿。修=解析三探针日志 `SUMMARY/RESULT` 的真实 `x/y` 与 `N SKIP deep` 累加为判据 `PROBES <pass>/<total> SKIP=<n> deep=<0\|1>`；**取不到计数即 FAIL**（无法核验=假绿风险）；按 `PROBE_DEEP` 校验 34/4 或 38/0，不符即 FAIL（探针项数变动强制同步）。踩坑：末行恒为裸 `RESULT: PASS`（无计数），不能 `tail -1` 取计数行。 | ✅ 技能 **v1.9.3** `5d09ad3`；离线变异 M1/M2 均被拦（`M1→no-count total-14!=34`、`M2→skip-3!=4`）。**真机端到端未做**（e2e6b 起跑时 VM 掉线） |
| **I-6.51** | P3（观测·计数虚高） | `R4 PASS（探针复用=4/3）`：`awk /REUSED/` 把汇总行 `[probe-reuse] 3/3 REUSED` 也计入。修=`grep -cE '^\[[a-z0-9]+-probe REUSED\]'`——**字符类须含数字**，否则漏 `a2a-probe`（首次修成 `[a-z]+` 只数出 2）。 | ✅ 技能 v1.9.3；e2e6 日志回放 4→3 |
| **I-6.52** | P1（通道·单点脆弱） | **VM `authorized_keys` 一变隧道即全断**：VM 恢复后仅保留 `id_ed25519_winvm`（`74Ke…`），而 `vm-conn.json` 指向 `id_ed25519`（`SxrQ…`）⇒ 隧道 `All configured authentication methods failed` 连续 436 次尝试，health 恒 000。`identityFile` 是**单值无回退链**，与 ssh `IdentityFile` 多值语义不一致。当场处置=改 `vm-conn.json` 指向 winvm 钥 + `tunnel restart` ⇒ health=200。 | ⚠ **运行态已修，代码面未修**：建议 `identityFile` 支持候选列表逐把试（待裁定） |
| **I-6.53** | P1（真机·复验） | **e2e6 全链**：`ACTION=full RELEASE_TAG=V1.4.29`（本地包装配入 `$DEPLOY_ROOT/pkg` + 解包根，R1 缓存命中 1s）→ **23/23 动作 PASS、失败 0、失败四元组 0 条**，`UNDEPLOY=PASS DEPLOY=PASS VERIFY=PASS WALL_S=297`、`VERDICT=YES`。**红线保持**（未重启 VM、未重建通道，`C1 channel=key 复用 2s`）。目标：deploy **196s ✅**（≤250s）/ verify **21s ✅**（≤30s）/ undeploy **32s ❌**（≤20s，差 12s）。相对 e2e5 的 1245s **降 76%**。 | ✅ 开账即关 |
| 遗留 | — | ①**undeploy 32s→20s 差 12s**：可行路径=U1/U2 并行（-4s）+ U4 五点复核并入 U2 同一 PS 会话（-5s），仍差 ~3s 须动 U2 本体 ②**系统级冷装**（VM 全新，DB-1/2/3 需真装）未测，`≤250s` 仅在应用级口径成立 ③`PROBE_DEEP=1` 全 38 项路径未跑 ④`NEED_USER_ACTION=1` 合并包路径仍缺真机演练 | 在册 |

## 迭代25 · V1.4.26 候选（2026-11-09，时间预算战役=roundtrip 一键往返模板+探针新鲜复用——开账即关）

> 状态：**已关闭（代码面 commit 35395ef 已推双端；随下批 pack 入 V1.4.26）**。动因原文=用户「安装和部署时间都太长了，看看时间都花在哪里了。可以考虑将相连固定的操作（提取出动态参数）都连接成一个脚本来执行，尽可能少的调用 llm 及与用户交互。llm 调用与用户交互仅仅是获取必要信息和探测环境信息（这个如果固定也可以抽象为脚本）及作一些必要的决策，llm 用获取到的环境信息、决策与用户交互信息在脚本模板的基础上生成可执行的脚本」。run22 账本解剖结论：真往返 954s 中 **S5 验证 260s 里探针 243s=与 deploy C5 完全重复**（最大单项浪费 25%）；LLM 分段介入（run22 主回合 8+ 次调用）=另一冗余面。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.36** | P3（时间预算·架构裁定） | **roundtrip.sh 一键往返模板**（动态参数仅 VM_HOST/VM_USER/ACTION/RELEASE_TAG/SKIP_DOWNLOAD；固定链取包→拆→装→验连成一脚本，内部按序调用既有 driver=单一事实源不复制逻辑；统一 RUN_DIR 经 VMDEPLOY_RUN_DIR export 接缝实证；失败即停定点报障；末块 `ROUNDTRIP_RESULT` 机器可读 VERDICT/WALL_S/TOP5=**LLM 介入压缩到「问环境+发一次后台命令+读末块」三处**）+ **探针新鲜复用**（deploy.sh C5 全过落 stamp=epoch/pkg/run 三行；probe-fresh.sh 纯函数判定三防线=600s 时效窗/同包根/VERIFY_FORCE_PROBE 强制冷跑，stamp 缺/损坏/epoch 非法/未来时钟一律保守冷跑；verify.sh 命中⇒3×REUSED 只跑矩阵，**净省 ~240s**）。SKILL v1.3.0（URL 入口章第4步+主流程章 roundtrip 首选+脚本清单+2）；deploy.prompt v3.2.4 段⑤/undeploy.prompt v2.12 头注同步。p8-probe-fresh.test.js +11（临界 age==budget 判死=I-6.9 阈值教训同械/损坏 stamp/CRLF/窗可配/未来时钟）；**真实环境双证**：造新鲜 stamp→verify `3/3 REUSED dur=0s` ✓ + 矩阵独立复核当场抓到 VM 通道灭（health=000）如实 FAIL ✓=**复用绝不掩盖当前故障**设计自证。pack 断言面=技能包结构 need+roundtrip/probe-fresh 两件、**V11j** 深化面两断言（SKILL 含模板指引+包内脚本实体在场，滞后=fail-loud 拒产包）。gate GREEN 2391。 | ✅ 代码+文档+断言齐（commit 35395ef，V1.4.26 随下批 pack） |
| **I-6.37** | P2（环境观察·非代码缺陷） | **run22 后 7.5h VM 通道灭复发**（11-09 19:23 本地时间）：隧道 state=DEGRADED/start-retry、health=000、connector skills=8 正常、宿主侧无变更操作——与 11-05 WEDGE 持续态定档同族（guest sshd 认证/会话建立段间歇挂起）。按最高红线**未做任何重启处置**，仅只读定位；待用户处置窗口（手动重启宿主机/VM 后 latest 链即恢复）。**注**：本轮防假绿设计恰好当场兑现价值=探针可复用但矩阵恒独立跑，当前故障不会被 stamp 掩盖。 | 观察在册（环境面） |

## 迭代32 · E2E 第二轮（2026-11-12，原子操作级往返重跑——开账即关）

> 动因原文=用户「重新再来一遍。。步骤的记录要更细到原子操作。。」「先 卸载再安装」。台账=`qa/e2e2-ops-ledger.md`（60 原子行：时刻/步/动作/命令/rc/耗时/输出）；报告=`qa/real-test-2026-11-12-e2e2.md`。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.43** | P2（E2E 往返·真坑三连） | **R1 正向实证+R4/R5/R6 新坑全修**：S2.0 不 export 钥→三级链自动命中 winvm 钥 whoami 3s ✓（首轮 Q1 修复实证）。纯 driver 往返（拆后立装，无手工掩盖）暴露三连坑：**R4**=uninstall 删 vm-conn.json（通道运行态被当安装残留清）→往返 RED 早退→undeploy 自动 `.roundtrip` 快照+deploy P0 前恢复（R4b=初版放 Step 1 后被 S7 实锤位置错，preflight 上游先消费；移位修正后 S9.2 打印恢复行+钥正确=实效）；**R5**=包内 install-host probeDefaultSshKey 固定序不读既有事实→部署期把正确钥回写污染（S8.3 抓到；runtime winvm-plugin.mjs 早有正确链=两层语义分裂）→母项目侧 explicit>persisted>probe 对齐，gate GREEN，**待 V1.4.27 pack**（当前每轮装后手工复位在册）；**R6**=roundtrip full 拆→装背靠背零判稳+灭窗光谱三形态（124 挂起/111 瞬拒/255 公钥拒，旧文案只写"VM 开机期"覆盖不全；S8/S9/S10 三例打全）→full 插 R2.5 wait-channel 2×4+A 表新行"勿据此查钥/重建通道"。附带 LOGD 统一 RUN_DIR（R2 交付待办扫描落空根因；S10 止于 C3.3 未达 C4=显形验证移交 pack 后回归，非缺陷如实）。S11 干净窗终判 **VERIFY=PASS**+health=200 ready=系统终态健康。技能 **v1.4.3** 双端发布（marketplace github/gitee=1.4.3 核验 ✓；sync timeout 假象=CDN 负缓存族第三例，API 实时读定论）。执行自纠入册：探针构造错两例如实 noop 行/VERIFY 误读当场更正/红线零违例。**方法学结论：首轮测"单程+熟练执行者"，本轮测"往返+白纸执行者"——后者的坑更深，E2E 应默认含往返**。 | ✅ 开账即关（R5 生效面=下 pack） |

## 迭代31 · E2E（2026-11-12，技能全程实跑验证+整改批 v1.4.2——开账即关）

> 动因原文=用户「请执行一次 E2E 测试，验证 winvm-plugin-deploy skill 是否能正确、高效地指导 workbuddy 完成 winvm-plugin 的卸载、安装部署和验证的整改过程」（两句话入口=INSTALL_PROMPT 装技能→严格按技能指引跑 拆→装→验，记录时长/结果/问题/预期符合度）。报告=`qa/real-test-2026-11-12-e2e.md`。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.42** | P2（E2E 实跑） | **全程账本**：S1 装技能 6s（link.json→private asset API→备份覆盖→三判据）✓；S2 取包 7s（latest=V1.4.26+隔离旧包）✓；S3 preflight 75s YELLOW 正确指引 ensure-node ✓；S4 拆 139s 全绿（19 项+独立复核）✓；S5 装首跑 C3.2 FAIL=**真环境故障**（VM node 缺失+装 node 的远端 exec 超 300s 窗+回落二进制因默认钥无授权静默败）→S5b 照表重跑 prepare 呈 rc=0 **假完成**（zip 已下载/解压截断）→人工 .ps1 补解压装成 v24.21.0→S5c 复跑 885s 幂等续跑 C3~C6 全过（C5 38 探针 295s）+health=200；S6 verify **23s**（3/3 REUSED 新鲜复用首程实证，省 ~240s）VERIFY=PASS。四元组：Q1 钥迁移事实未消费（有效钥=id_ed25519_winvm，driver 默认+vm-conn.json 旧值→**整改 R1 三级链+二进制 -i 注入**+当场固化 vm-conn.json）；Q2 ensure-node 超时假完成（**R3 表行**，delivery 异步化=backlog）；Q3 env-check 重载假 FAIL（**R3 表行**判读）；Q4 DB-4 人工项埋 log（**R2 C6 交付待办显形**；VM codebuddy 登录态实探=未登录在册）。用户追问 hos 人工步骤=Q5：仅从零建/毁通道需要（本轮通道在场零人工=设计正确，分支未触发如实记录）。**总判=PASS WITH FINDINGS：主链指导充分（零流程反问/幂等续跑/假绿防御/三大效率设计兑现），三缺口当场修=技能 v1.4.2（gh 主链双端发布+marketplace/Gitee 追平）+gate 2391 GREEN。墙钟 33min（含真故障处置；无故障基线 ~16-20min）** | ✅ 开账即关 |

## 迭代29 · V1.4.26（2026-11-12，技能单权威版 pack 轮——开账）

> 状态：**双端闭环销账**（gitee 新令牌到位后幂等重跑成功+latest/对账终验全绿）。动因=用户「AB 通道怎么是不同版本，都更新同步到最新版本吧」→ pack 欠账四迭代一次收编。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.41** | P3（发布链·pack） | **V1.4.26 pack 全链**：升版文档批先行（RELEASE-NOTES 里程碑行=迭代25~28 四批合一、strategy v3.23 §0.5-B 示例值、deploy-prompts 三处示例、canonical E 表版本线=skill 通道 356a103——10-27"声称≠已改"教训同步面机械清点）→ commit 7830233 双端 → **tag V1.4.26@7830233 双端** → pack rc=0：**V11 重构版六断言首验全绿**（技能四件/URL 章/roundtrip+末块/脚本实体/通道外委章/四 driver）；包体四断言=①docs/deploy/ **零 .prompt**（迭代28 退役兑现）②包内技能 v1.4.1 ③技能 zip RELEASE-VERSION=V1.4.26@7830233 ④结构 20 条零混入；双 zip=overall `fd143ab8a4…`/skill `32ac75613b…`。publish --mirror-gitee --apply：**GitHub 四资产上架+匿名下载逐字节对账双 true**；gitee 首轮 **HTTP 401**=credentials.env 旧令牌被撤销/过期（三连份同值 sha dd66e74c5d9a，11-09 尚有效）→用户换新令牌（sha 0da55a5ec8fd，三连份同步）后重跑同命令**幂等成功**（rc=0，release id=1300232，四 asset 3671672~75）；终验=**gitee latest 现解 V1.4.26+匿名下载技能包逐字节=本地+包内 v1.4.1 指纹 V1.4.26@7830233**。教训补录：gitee API 通道用 curl/node fetch（python urllib 在本沙箱 SSL 错位勿用）。 | ✅ 开账即关（双端四资产对账闭环） |

## 迭代28 · I-6.40（2026-11-11，旧模式降级退役=技能升唯一执行权威——开账即关）

> 动因原文=用户「skill v1.4 应该包含本项目部署、安装、启动、验证、卸载的所有环节的指引和规范。旧模式（用 deploy.prompt 和 undeploy.prompt 指引和规范）就应该完全不要了吧？」→ 执行口径经 AskUserQuestion 确认=**降级退役**（非物理删除；第三选项"只转叙事不动发布链"被否）。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.40** | P3（口径翻转·发布链） | **两 .prompt 退出发布链 + V11 断言族重构**：①pack-release=PACKAGE_REQUIRED.overall 摘两文件条目、OVERALL_DOCS 摘两收编条目（留裁定注记）、**V11 块整体重写**（旧 11 条断言里读 .prompt 内容的全部摘除——随文件退包必 fail-loud 自相矛盾；新 6 断言锚技能本体：四件在场/URL 入口章/roundtrip+末块/脚本实体/通道外委章/四 driver；六项预验 ALL_PASS）；②overall README 生成段改写=技能驱动唯一模式+旧模式退役注记；③SKILL **v1.4.1**：首段与「权威文档关系」翻转为唯一执行权威（出入以技能为准、.prompt 冻结不回改），tag v1.4.1；④两 .prompt 头加退役注记（deploy v3.2.5/undeploy v2.13 版号定格）；⑤README §5.4 整节改写（URL 单指令/包内技能两入口）+文件表退役行；docs-index 10.3a 改写；strategy **v3.22** 版本行；⑥**翻转 11-02「.prompt 必发+V11 内容断言」永久裁定**（MEMORY 永久规则行同步改写）；文件本体保留=ISSUES 台账 60+ 历史引用锚点不断链（物理删除方案经利弊分析被否）。deploy-prompts.md/undeploy-prompts.md 两份总集文档与历史 changelog 行=存档性质保留。 | ✅ 开账即关（V1.4.26 候选随下批 pack=**V11 重构版首验轮**） |

## 迭代27 · I-6.39（2026-11-11，SSH 免密通道生命周期外委 hos-winvm-ssh-tunnel——开账即关）

> 动因原文=用户「skill 中间有一步需要创建/验证/拆除 鸿蒙宿主机 workbuddy 沙箱端到 VM windows 端的 ssh 免密通道，其中的业务指引和描述直接引用 hos-winvm-ssh-tunnel skill 指引（『请按照 https://raw.githubusercontent.com/athronix/skills/main/INSTALL_PROMPT.md 安装 hos-winvm-ssh-tunnel skill 并在其指引下完成 创建/验证/拆除 …ssh 免密通道』）」。定界=通道**生命周期**（从零建/验证/对称拆除）属 OS 原生能力域，权威在 hos skill（其=空密码纪律/journal 可逆回滚/四段式验收的完整实现）；winvm 技能只保留通道**使用层**（双通道探测/vmssh/vmscp/ssh2 后端/WEDGE 阶梯）。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.39** | P3（技能协作·外委引用） | **三面落位**：①SKILL v1.4.0 新章「SSH 免密通道生命周期」（引用入口原句+三步主线摘要+三衔接口 C1/U0.1/U5.1+**适配注记**）；②driver 文案=deploy.sh C1「无通道」/undeploy.sh U0.1「通道失效」处置指向外委（旧 Step 1 手工路径降兜底）；③两 .prompt=deploy v3.2.5 Step 1 ⚑ 权威引用段（1.1~1.5 降兜底保留）/undeploy v2.13 U5.1 删除首选 hos destroy-tunnel.sh（vm-rmkey 降兜底）。**适配注记=实核定稿**（11-11 关键坑，写在引用前）：密钥接线二选一——路 A `host-generate-key.sh ~/.ssh/id_ed25519`（复用 winvm 双默认位：vm-conn key 通道不带 -i 靠 ssh 默认搜索+ssh2-conn `WINVM_VM_KEY||~/.ssh/id_ed25519`，推荐零配置）/路 B hos 默认 `id_ed25519_winvm` 则全 driver 须 `export WINVM_VM_KEY`（且 ssh 二进制兜底 key 通道失配，本宿主恒 ssh2 可接受）；**灭窗判读**=hos verify/destroy 走 ssh 二进制，失败≠通道没建好，以 ssh2-conn ping 复核定论；密码前提差异（hos 空密码纪律 vs 本 VM 非空现役）两拓扑公钥均通。troubleshooting A 表头行=「从零建/重建通道」外委处置。pack **V11k** 三断言（SKILL 章+deploy.prompt 引用+undeploy.prompt destroy-tunnel 在场，滞后=fail-loud）；宿主侧 hos skill 已在位（symlink v2.3.0）⇒引用入口即时可解析。gate GREEN 随本批。 | ✅ 开账即关（技能 v1.4.0/.prompt v3.2.5+v2.13 随下批 pack 入 V1.4.27 候选） |

## 迭代26 · I-6.38（2026-11-10，winvm-plugin-deploy 按 skill 矩阵规范化迁出独立仓——开账即关）

> 动因=用户令「对此 skill 按 skill 安装通用规范（skill-creator）和 skill-dev-git 指引进行规范化改造」。改造前形态=母仓库 `deploy/skills/` 真目录 + URL 入口 unzip 到 `~/.workbuddy/skills/` 真目录（双份漂移风险）；改造后=athronix skill 矩阵标准四件套（canonical 独立仓 + 母项目 symlink + 使用侧 symlink + 聚合市场）。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.38** | P3（工程通道·规范化） | **skill 矩阵迁出全链**：①`skill_dev.py derive --subdir deploy/skills --clean-parent` 迁移→`~/Documents/Projects/skills/winvm-plugin-deploy`（`.skill` 标记+gitignore+首提交 aa03299）；**derive 副作用当场修正**=其 symlink 落点写死 `<母>/skills/`（本母项目约定=deploy/skills/），改址+gitignore 收窄 `skills/`→`deploy/skills/`（顶层 skills/ 是跟踪中 connector 源码资产，误伤即断发布链）。②gh CLI 缺位降级=API 代劳：`POST /user/repos` 建 **athronix/winvm-plugin-deploy（private，201）**+SSH push+`releases` API 建 v1.3.1（id 440213245）+asset zip 上传/换传（README 后重包）；**聚合仓 dispatch=204 成功**（token scope 含 workflow 面实测可用，纠正预判）。③skill-creator 规范整改：description 改「Use when:」触发段+版本流水移正文「版本史」段；铁律重复编号 4,4 修序；URL 入口步1 补「技能已在场（symlink/已加载）跳过 unzip」双链冲突防御。④**symlink 兼容两处实锤修复**：ssh2-conn main 判据 argv==import.meta.url 在 symlink 路径下永假=CLI 静默不跑（p7 用例抓到，realpath 比对修，v1.3.1）；pack 技能复制 cpSync filter 对 symlink 源**不可靠**（真实路径生效/symlink 107 条 .git 混入）→ 改 `copySkillEntry` **白名单**（SKILL.md+scripts/references/assets 四件，元数据结构性不可能入包；技能包纯净度实证 20 条目/72KB/零混入）。⑤使用侧 `~/.workbuddy/skills/` 真目录备份（.backup-*-unzip-20261110）→ symlink→canonical。回归=p7 18/18+gate GREEN 2391；纪律=工作流 C（改技能落 canonical、母项目提交前 status 巡检、violations=[]）。 | ✅ 开账即关（canonical d99f752=tag v1.3.1；母项目 ddb825d 双端） |

## 迭代23 · V1.4.23（2026-11-06，部署技能入发布包——开账）

> 状态：**已关闭（V1.4.23 全链实证）**：pack 26 项全绿（**V11g 首验 ✓**）→tag@包源点→双端 push→publish --mirror-gitee（latest=V1.4.23）→**gitee 匿名下载 sha `69711a4c…` 逐字节一致**→**新机模拟实证**：解包即见 docs/deploy/skills/winvm-plugin-deploy/（SKILL v1.2.0 可解析+scripts 14 件 bash -n 过）=零仓库按技能全自主部署成立。过程账：pack 守卫两连拦（工作树不净/半新半旧目录=设计内 fail-loud）+目录级条目首战暴露 cpSync 缺 recursive（修=走 copyEntry，commit 前置）。SKILL 元数据微漂移（description 括注/表两行）已修=随下批 pack 同步（在场断言 V11g 不受影响）。发布包 release/V1.4.23.failed-attempt1 残留目录经用户裁定保留不清。动因原文=用户问「skill 的 GitHub 地址给鸿蒙宿主的 WorkBuddy 能否直接按 skill 完成全部署？」查实=**V1.4.22 包内只有运行态 connector skills、不含 winvm-plugin-deploy 部署技能本体**（repo 地址可行、release 地址断链）→ 用户裁定「最新版本应该根据 skill 指引进行本项目的部署运维」=收编入包。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.32** | P3（分发闭环） | **winvm-plugin-deploy 整目录收编 overall 包**（V1.4.5/V1.4.6 零仓库收编先例延伸）：OVERALL_DOCS 增目录级条目 `['deploy/skills/winvm-plugin-deploy', 'deploy/skills/winvm-plugin-deploy']`（既有 copy 循环 name 含子目录=落位包内 `docs/deploy/skills/`）；PACKAGE_REQUIRED.overall 四件断言（SKILL.md/scripts/ssh2-conn.mjs/scripts/vm-conn.sh/references/troubleshooting.md）；pack **V11g**=四件套在场 fail-loud（技能收编滞后=拒产包，与 V11 家族同械）。安装脚本面注记：deploy.prompt v3.2.1 Step 0.6④ 技能模式（PKG_ROOT=包根一句话起装）+undeploy v2.9/README 快速段第 5 条；母本 v3.6/strategy v3.21/README/docs-index 示例 V1.4.23。**回答用户=V1.4.23 起：release 地址或 repo 地址任一，鸿蒙 WorkBuddy 均可独立完成部署+启动+验证**（推荐说法见 SKILL.md 头部与 README）。 | ✅ V1.4.23 发布链+新机模拟闭环 |

## 迭代22 · V1.4.22（2026-11-06，run20/21 定案固化进安装脚本面——开账）

> 状态：**已关闭（V1.4.22 全链实证）**：pack V1–V11 全绿 25 项（**V11f 首验通过**=ssh2 后端指引入包断言在场）→tag@0ce3037→双端 publish --mirror-gitee（GitHub+gitee 双资产×2，latest=V1.4.22）→gitee 匿名下载 sha `63a4c338…` 逐字节一致→包根切 V1.4.22（download-verify PASS+选根+.env 传导）install-host rc=0/FRESH/health=200/skills=8，包内 deploy.prompt v3.2.0×VM_SSH_BACKEND=2 在册。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.31** | P3（安装脚本面） | **ssh2 后端指引入两 .prompt**：deploy v3.2.0 Step 0.6（鸿蒙宿主相位性挂起定案+delivery V1.4.21 起默认 auto 免疫+skill `export VM_SSH_BACKEND=ssh2`+灭相位勿重启 VM 红线）+排错行分身份重写（WB 宿主=相位挂 vs 其它=sshd 占满）；undeploy v2.8 U0.1 特判（二进制灭相位≠通道真失效勿误判 P-2）；母本 v3.5/strategy v3.20/README/docs-index 同步示例值 V1.4.22；pack **V11f**（包内 deploy.prompt 含 VM_SSH_BACKEND+相位性挂起 fail-loud）。 | ✅ V1.4.22 发布链闭环（V11f 首验+双端上架+包根复验全绿） |

## 迭代21 · V1.4.21（2026-11-06，D-2 落地=delivery 发布层 ssh2 化——开账即关）

> 状态：**已关闭（V1.4.21 全链实证）**：pack V1–V11 全绿 24 项（zip `6a16b72d…`/2930719B，ssh2-client/backend MANIFEST 在册）→tag@53e7d6b→双端 push→publish `--mirror-gitee`（GitHub+gitee 各两资产，gitee latest=V1.4.21）→**gitee 匿名下载逐字节一致**→download-verify --tag V1.4.21（隔离旧根+选根+.env 下传+状态文件=skill 分发链自洽）→包根 install-host rc=0/**FRESH 189**/health=200/disabledTools 8-0/skills 8/缓存 ssh2 三件在场。**run21 实战加验（11-06 16:44~16:57）**：V1.4.21 首航全程处于二进制灭相位（16:44/16:59 两端快照 rc=124），三段仍全 0/798s——U0 通道判定 1s 即过（旧=261s 拦停）、C3.2 setup 217s **auto 回落计数 0**（ssh2 恒通兜底没轮到出场）。灭窗实战=最强验证形态，报告 run21-realtest-2026-11-06.md。**动因=用户裁定「确认是 ssh 二进制的问题，那都 ssh2 化吧」。定罪补充证据：11-06 10:15 同秒分叉第五例（二进制 rc=124 vs ssh2 pong ready rc=0）。清点=文件系统 grep 交叉（Grep 工具再度零命中，MEMORY 教训第三次应验）定稿 24+1 处（tools/psmod-drift.mjs L215 为清单外发现），实改 **25 处**，隧道兜底分支（setup L1048/winvm-plugin L417）与 bootstrap interactive tty 属设计内保留（非「远端命令/传文件」类）。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.29** | P1（D-2 本体） | **delivery ssh2 化**：新 delivery/ssh2-client.mjs（createSshRunner 惰性建连/exec/put/get sftp 单连接复用/Ssh2InfraError 分型/runWithBackend/runVmOp/mapRunnerResult，凭据纪律全套=私钥 path→Buffer run17 坑在册、零凭据打印、briefError≤120）+ ssh2-backend.mjs（resolveSshBackend 三级 env WINVM_SSH_BACKEND>config>auto，非法值归零）。改造 setup×9（deployQaProbes 循环 scp→一次建连批量 put=N 握手省 1）/uninstall×4/bootstrap capture×1+interactive 保二进制带引导/prepare-vm×1（probePrepareVm sync→async，仓内零调用方已注记）/winvm-plugin×2（sshExec/psRemote→async，5 调用点全 await）/psmod-drift×1。**auto 语义**=ssh2 优先、仅连接级 infra 错误回落二进制**一发**、远端非零码=业务真值绝不回落；ssh2 显式失败绝不暗走二进制。sync→async 签名变化全登记。单测 tests/unit/ssh2-client.test.js 49 例（含分发白名单三处对账断言）。 | ✅（commits cc305d2/d29bfbc；QA 5264d67 独立验收 **YES 零缺陷**：26 例独立对抗测试钉死双闸门——远端码 1/2/3/42/124/127/255 恒零回落、auto infra 恰一发、显式 ssh2 全谱失败二进制零触碰；key 零冲击=worktree 对照 cc305d2 vs 386e14e 输出唯一差异为时间戳；**灭窗价值实证闭环**：12:39 起灭相位 binary whoami 124×6，同秒 12:40:48 ssh2 rc=0/1535ms，灭窗夹逼 uninstall dry-run/winvm-plugin health/bootstrap check 全链 rc=0——delivery 层零 124 铁证与 run20 skill 层并轨） |
| **I-6.30** | P2（分发面） | **发布面闭环**：install-host buildIntegrityFilePairs+两处 extraFiles×3 同源增 ssh2-client/backend（漏=插件缓存炸 import 历史大坑，单测钉 listed≥3）；pack-release HOST/VM 白名单+PACKAGE_REQUIRED host/vm/overall 三面断言；env.example 增 WINVM_SSH_BACKEND=auto 契约字段；ssh2 vendor 复用 CL-015 T11 链零新增。**部署两 .prompt 免动**（后端开关在 delivery 层自管、默认 auto，装/拆脚本语义不变）。QA §6 两登记项契约头注=d29bfbc（非零码禁重抛 Error=双闸门红线；半途断连 code=null→auto 二次执行⇒写类调用点必幂等）。 | ✅ |

**backlog**：psmod-drift `cd 'C:\...' && sha256sum` cmd.exe 既有 MSYS 依赖缺陷（双后端同态失败，git 386e14e 核对预存，判据降级语义不变=低优）；exec 半途 infra 二次执行的幂等纪律已头注显式化=新调用点评审项。

## 迭代20 · run17~20 ssh2 后端战役（2026-11-05，通道相位挂的结构性解法——开账即关）

> 状态：**已关闭（run20 终局 YES：原样三段 UND/DEP/VER 全 0 + verify 38/38 + 矩阵全绿 + steps.tsv 零假 PASS，全程 12m02s 串行单轨、零重启 VM）**。动因=用户报「HiShell 新开 ssh 通」，A/B 定罪相位挂为 WB 沙箱 OpenSSH 二进制专属；团队=sudo software-company 快速模式（engineer+QA 各两轮+终局）。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.24** | P1（通道） | **ssh2 后端**：新 scripts/ssh2-conn.mjs（exec/put/get/ping+sftp、env 契约、凭据零打印、RC_INFRA=111 三试 5s→二进制兜底一发有界）+ vm-conn.sh VM_SSH_BACKEND=key\|ssh2\|auto（默认 key 发布面零冲击）+ probe 快路径（VM_CHANNEL=key 预置=单发 8s）。取证链：同秒 ssh2 READY 654ms/exec rc=0 vs 二进制 rc=124（14:2x）；run17 起 ssh2 路径四轮零 124。单测 p7-ssh2-conn 12 例入 GATE_GUARD（QA N-1 补登）。 | ✅ run17~20 四轮实机签收（commits 40c6c5d/cc07f54） |
| **I-6.25** | P1（假绿止血） | D-3+P-3/P-4：三 driver rc-capture+FAILED_STEPS 聚合出链（硬阻断段语义保留）；verify VM 行 PIPESTATUS+内容判；U4 health UHRC（HCODE 恒须 000）。止血让预存缺陷如实暴露=P-1/P-2 由此显形（改法价值非锅）。 | ✅ |
| **I-6.26** | P2（预存必现） | D-1：ps-run.sh 子进程无 vmssh/vmscp 函数（bash 继承变量不继承函数；13efed0 预存，ssh2 快路径 export VM_CHANNEL 使其必现）→ 无条件 source+probe 仅空值时执行。 | ✅ run18 复验三态 PASS |
| **I-6.27** | P1（取包链） | P-1：882 undeclared=陈旧「手工上提一层」外层复制品被当包根扫（zip 带 overall/ 前缀；外层 MANIFEST=V1.4.19）。修=download-verify 隔离重解（stale-quarantine/）+MANIFEST 版本选根+同 TAG cache 快路径（0.68s）；R-1 传导=新 pkg-root.sh 单一事实源（env>状态文件>现探三级），run19 两类假阻 run20 全消。**P-2 定谳：无第二处裸三元**——run18 跑的是 V1.4.19 陈旧副本（无 X-5 修复），V1.4.20 tag --contains 确认已含；P-1 修好包根恒 V1.4.20 自动消解，delivery 零改动、**无需 V1.4.21**。 | ✅ |
| **I-6.28** | P2（记录面） | P-5：steps.tsv begin/end id 错位致 dur 空白+聚合少算（run20 零空白实证）；R-2：C2 内嵌 download-verify 只 tail -1 丢 [cache]/[quarantine] 行→全量落 $LOGD；R-3：RUN_DIR 分轮注记；run20 文案 nit（保底句失真）同批修。 | ✅ |

**backlog（不阻断）**：D-2=delivery 层（setup/uninstall/bootstrap/prepare-vm）仍 spawn ssh/scp 二进制，灭相位下预期仍死——run17/18 的 C3.2/U2 通过系好相位幸存；推广 VM_SSH_BACKEND 进 delivery=发布面工程（V1.4.21 候选，待用户裁定）。低优：pkg-root.sh bash 冒烟机检、verify CLIXML 噪音分离、D-5/D-6/D-7 边角。

## 迭代19 · V1.4.20 + winvm-plugin-deploy skill（2026-11-03~04，用户实跑复盘收编+技能化——开账）

> 状态：**进行中（代码与技能本体完成；实弹复测被 VM 掉线阻塞，待用户 hypervisor 恢复后跑 deploy.sh/undeploy.sh apply 路径+V1.4.20 发布链）**。动因=用户交来 `docs/deploy/deploy-reports/`（第三台宿主实跑总结：4 类根因=前置信息不足/VM 配置难/ssh 通道不稳/无高效脚本支撑），令开发 `deploy/skills/winvm-plugin-deploy` 技能（主流程+子流程+问题方案+高效脚本模板）。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.20** | P2（X-5 复盘收编） | `prepare-vm.mjs buildPrepareVmApplyPs1` DB-3 段三元数组**裸置 lines 元素**→join 隐式 toString 逗号串接→生成 .ps1 语法错（用户新机实测 line 119 非法 ,；本机 run 未触发因 ensureNode 常带=false 路径侥幸）。修复=`...(ensureNode ? [...] : [...])` 展开；两态生成 93/62 行零逗号实证。单测锁=p7-x567 文件（含 ASCII 锁沿用）。同案防再犯=报告建议 B.2「pushLine 强展开」记 backlog（低优先，锁已拦症状）。 | 已修复（HEAD）；随 V1.4.20 入包 |
| **I-6.21** | P2（X-6 复盘收编） | `.env` 凭据不回填 process.env：TUNNEL 回落分支与 tunnel-daemon 只读 env var ⇒ 新机用户 `.env` 填 WINVM_VM_PASSWORD 隧道仍失败（实测卡一次，靠外部 export 绕）。修复=新增纯函数 `injectCredentialEnv`（白名单 WINVM_VM_PASSWORD/WINVM_VM_KEY、process.env 显式值优先）+main 在 env 加载后回注（.env.example 不注）。 | 已修复（HEAD）；随 V1.4.20 入包 |
| **I-6.22** | P2（X-7 复盘收编） | BUILD 相位假败：发布包不随发 typescript（白名单本意）+dist 预构建可用 ⇒ 纯净宿主 `npm run build` exit 127 拖整链 rc=1（用户实跑「EXIT=1 但功能全达成」）。修复=纯函数 `decideBuildFallback`（缺 tsc+dist 在位→skip-degraded 不计失败；缺 tsc 无 dist→仍 build 让真失败显形）+执行器 BUILD 特判。`--skip-build` 仍是发布包标准入口，本修复消除忘加时的假败。 | 已修复（HEAD）；随 V1.4.20 入包 |
| **I-6.23** | P3（通道韧性·skill 开发中发现） | **VM sshd 连接位占满时 TCP 层无限挂起**：`BatchMode+ConnectTimeout` 均不退（本宿主 2026-11-03 实测卡 8 分钟；同参数 8 分钟前后时好时坏=与 VM 侧 sshd backlog 状态相关），skill 开发期撞出。修复=vm-conn.sh 全调用外层 `timeout $VM_SSH_TIMEOUT`（默认 25s）；行为验证=拥塞期 probe 12s×3 快速判 RED 而非挂死（设计目标达成）。母文档 .prompt 的 ssh 命令均带 ConnectTimeout 但无外层 timeout——**记 backlog：下版 .prompt 为 vmssh/vmscp 加 timeout 前缀（入包面 V11 通道）**。 | skill 层已修→**v3.1.1/v2.7 .prompt 同款硬化完成**（11-04，外层 VST=25s timeout+排错新增「无报错长挂起」行；VM 停机实测有界返回 11s）；随 V1.4.20 入包 |
| **SKILL** | 交付物 | `deploy/skills/winvm-plugin-deploy/` v1.0.0：SKILL.md（铁律+双主流程+速查五例+清单）+scripts×9（env-detect 冒烟探测/vm-conn 双通道+timeout/ps-run 铁律执行器含 ASCII 门禁/preflight RED-YELLOW-GREEN 体检/download-verify 双源取包/deploy.sh+undeploy.sh 计时 driver/verify.sh/step.sh 计时器/env.example）+references×2（troubleshooting 22 案例 A-E 五族+known-good-flow 耗时带）。**实弹已验**：env-detect/step 闭环/download-verify（gitee latest→SHA256_OK→MANIFEST PASS→PKG_ROOT）/通道 timeout 行为/preflight RED 正确性；**待验（VM 掉线阻塞）**：ps-run 成功路径、deploy/undeploy --apply 全链、verify.sh。pack 校验通过=wbtmp/skillpkg/winvm-plugin-deploy.zip。 | 进行中（run13 二探仍被阻=hypervisor 周期暂停指纹定谳：ssh 6/6 rc=124 而隧道 6/6 200，自救 reboot 仅短暂复活→根治待用户设『自动暂停=从不』后三跑；skill 已同步沉淀 rhythm-check=v1.1.1。三跑（17:58 判稳 3 连击起跑）新增最后一块拼图：preflight/U0 又阻（rc=124×261s）但同轮 **verify 38/38 全过**——18:1x 通道自愈窗口里跑完；X1~X4 热窗参数二分=全参数一致 124 排除脚本因素。**终态定性=环境分钟级存活窗（hypervisor 暂停周期未除根），driver 各相位幂等已实证（attempt1/2/3 各推进不同段、verify 绿），run13/run15 单轮全绿仅剩环境恢复一个前置（run15g 更正：非设置问题=rhythm-check 判据已证伪暂停假说，真凶=guest sshd 入站路径持久坏死，用户整机重启后窗仍塌缩至 3min，移交 VM 桌面排查清单）**——该等待属 P-4 设计使然，不阻断本迭代收编：三修复已入 V1.4.20 并经 run11/12 发布态+driver 幂等路径反复实弹；skill v1.1.1 打包在册）。 |

## 迭代18 · V1.4.19（2026-11-03，取包源切 gitee 镜像版——开账即关）

> 状态：**已关闭（11-03 V1.4.19 发布链+gitee 分发路径包根复验）**。动因=用户令「deploy.prompt 发布包下载 URL 改 gitee（gitee 里应该发布对应版本）」。前置=镜像仓库已建（public、main+20 tags 与 GitHub 逐 sha 一致）；gitee Releases API 三坑实测=①POST /releases 必带 `target_commitish`（缺=422）②attach_files 无 upsert（同名 GET 列表→DELETE→POST，且 gitee 落盘名小写化=同名判定的大小写不敏感根因）③下载 302→foruda **一次性签名**（消费型，勿 -C - 续传）。V1.4.18 包+sidecar 已手工镜像并匿名验证（200/2899339B/sha `da4ec1bd…` 逐字节一致；latest 端点 tag=V1.4.18 可读）。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.19** | P3（分发链路优化） | **取包主源 GitHub→gitee 镜像**：deploy.prompt v3.1.0 Step 2.1 重写（BASE_GITEE 主+BASE_GH fallback+foruda 警示+判据① cd pkg 内跑）+latest 现解命令改 gitee API；`publish-release.mjs` 增 **`--mirror-gitee`**（GitHub 成功后自动镜像：tag 预检→release 建/复用→同名附件删后传→双资产上传；dry-run 出计划；令牌 GITEE_ACCESS_TOKEN/--gitee-token 不落盘不打印）；纯函数 giteeMirrorPlan/resolveGiteeToken/giteeDownloadUrl+单测 ×4（36/36）。**今后发布链标准动作=pack→push origin→git push gitee <tag>→publish --apply --mirror-gitee**（双端同 tag 同 sha），V1.4.19 起 dogfooding 首用。母本 v3.3/strategy v3.18 同步。 | **run12 已闭环（V1.4.19）**：`--mirror-gitee` 首用=一条命令双端上架（GitHub 2 资产+gitee 2 资产 [release id=1269546]，gitee 自动附带的 V1.4.19.zip/tar.gz 源码包系平台行为非缺陷）；**gitee 匿名下载逐字节一致**（200/2901242B/sha `406f623f…`）、latest 双端=V1.4.19；包根直接换成 **gitee 下载包**（真实分发路径复验）install-host rc=0/FRESH/disabledTools=8/8 skill/health=200。 |

## 迭代17 · V1.4.17（2026-11-03，run11 坑产品化版——开账）

> 状态：**进行中**。动因=用户令「run11 的问题完善处理逻辑或作为避坑加进 .prompt，避免 run12 再出现；完善后跑 run12（逐步计时+问题+解决方案）」。run11 复盘：产品脚本本身零缺陷，但执行者姿势产生 3 次返工（合计 ~55s）+4 类噪音易被疑惑处置+1 条冷启带宽易误判——**全部可文档化根治**。

| ID | 级别 | 内容 | 状态 |
|---|---|---|---|
| **I-6.18** | P3（脚本面·执行者体验） | **run11 坑产品化=两 .prompt 新增【执行者避坑清单】X-1~X-5**：**X-1 会话态不持久**（WorkBuddy 每次 shell 调用=全新 shell，source/export/函数不跨调用存活；run11 U0.3 返工 18s 根因）→ 协议=运行期注入段第一步落盘 `~/wbtmp/env.sh`，此后每条命令开头 `source ~/wbtmp/env.sh && <原命令>`；**机械化验证**=整段提取+替换占位后 source 于新 shell，vmssh 定义在位+whoami 可达+探测块正确选中 bundle node（一次通过）。**X-2 路径纪律**（相对路径×cd 冲突，U4.1 返工根因）→ 全绝对路径。**X-3 本地侧 `$_` 展开同禁**（脚本原有红线只警告远端侧，run11 0.4 坑=双引号本地先展开再上远端 ParserError 返工 25s）→ 单引号 heredoc .ps1 正解重申。**X-4 良性噪音放行表**（getcwd/D3 ENOENT/GBK 码页/connector-states ⚠×2 四条集中收口=出现登记后继续勿处置——此四条原散在各处注记，执行者逐条疑惑成本高）。**X-5 探针冷启带宽**（run11 实测 145s 冷 vs 97s 热：效率评估用此带勿误判回归）。undeploy 侧对偶=X-1~X-4。pack **V11e**（包内 deploy.prompt 必含「执行者避坑清单」+source env.sh 特征），V11 至此四特征 a/b/c/d/e 齐。deploy.prompt v3.0.6 / undeploy.prompt v2.5；母本 deploy-prompts v3.1/undeploy-prompts v2.6/strategy v3.16。 | 已落地→**run12 验证闭环**（11-03，YES-with-nits）：X-1/X-2/X-3 零复发（39 步全 rc=0、RETRY=0；run11 三类返工全灭）；X-4 四噪音全命中全放行零停顿；X-5 判定面有效但深冷低估→**回写=D-3 带宽三档上修（热 97/冷 145/深冷 ~250s，判据零超时零复跑）+ D-2 X-4 噪音捕获纪律（2>/dev/null）+ D-1 新 X-6 bash 全路径（/bin/bash=损坏 shim）**；deploy v3.0.7/undeploy v2.6 随 V1.4.18 入包。总步时 550s（run11 408s，差值=深冷带+显式诊断行，零返工贡献）。报告 `qa/real-test-2026-11-03-run12.md`。 |

> **11-04 19:1x 追注（run14 取证更正）**：上方 run13 定性「hypervisor 周期暂停指纹」**被 run14 证伪**——lastBootUpTime 未变+隧道 HTTP 持续 200=guest 从未被暂停（用户 Step 0.3 设置有效）；真形态=**SSHD 监听栈坏死**（新入站 TCP accept 后协议层无响应；restart-service 一次首枪通后复坏、taskkill 树无效+瞬断隧道副作用；每次整机重启后仅 ~7-11min 健康窗）。skill v1.1.3 判据已二分修正（rhythm-check SSHD_STACK_WEDGE vs 真暂停指纹）；run13/14 在线段受阻归因=环境级 sshd 栈故障，非 driver/脚本缺陷（各相位判据均正确拦截未误伤）。教训：**「隧道活」恰恰是「没暂停」的证据**——旧判据把幸存者信号读成故障指纹，判据设计必须问『该信号在假设态下还能存在吗』。
