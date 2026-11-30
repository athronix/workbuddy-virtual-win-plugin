# 项目记忆全量版（2026-11-30 重整，原 MEMORY.md 正文）
> 由 MEMORY.md 拆分而来，保留全部红线/发版/待办细节。MEMORY.md 只留短索引。

# 项目记忆 · winvm-virtual-win-plugin（索引版）
> 全量=`MEMORY-full-20261120-1300.md`｜交接=`.workbuddy/README.md`｜细节=`qa/`+`docs/release/ISSUES.md`｜决策台账=`~/winvm-deploy/deploy-session.md`
> 架构真相=`docs/design/proj-arch-review/`：改核心逻辑前读 `04-FINDINGS.md`+跑 `verify-claims.mjs`(17/17)；单页入口=`15-OPTIMIZATION-DIGEST.md`（`05`/`10` 是过程稿不必读）；下版定稿=`11-…VNEXT.md`+`12-…THREE-PARTS.md`（`11` 已取代 `05` 的 B-1）。

## 架构
宿主 WB 插件(鸿蒙) → Win11 VM `172.16.100.2`(用户 `User`，密码不落库) = 54 能力 / `/mcp` 直调 + `/a2a` 委派；VM 服务只听 `127.0.0.1:18443`（计划任务 `WinVMBridge.Service` 托管 `ps-bridge.ps1`，改 `psmod/*.ps1` 必重启）；另挂 `/mcp/browser`(33，**无白名单=全量**) 与 `/mcp/desktop`(25，VM 白名单；上游 75) 两 stdio 上游，**共用同一隧道只差 path** ⇒ 三面合计 **112**。部署权威=`winvm-plugin-deploy` skill（symlink→`~/Documents/projects/skills/winvm-plugin-deploy`，只改源码仓一处）。
VM 侧真实落点=`C:\WinVMBridge\packages\<pkg>\dist\`（**不是** `repo`/`delivery`），计划任务 WD=`...\packages\vm-service\dist`。**核验落点先 `Get-ChildItem -Recurse`，别猜路径**（本轮猜错两次白跑）。

## 当前态 2026-11-30
- **V1.4.41 全链闭环**：commit `13d95c9`／tag `V1.4.41`／8 端点 release／`DEPLOY=PASS` 123s／探针 34/34／三向判别✅／VM 引擎逐档实证✅／4 端点 main=`3a9d35c`。V1.4.40 亦闭环。技能仓 v2.6.4+(`HEAD=83c0809`)。
- **★ 分级语义（owner 裁定，V1.4.41 生效）**：`L0/L1` 通过；`L2` 审批(可依配置免批)；`L3` **及未分级/未知/非法值** 必审批。三落点：① `contracts/src/risk.ts` `riskOrder()` 非规范值→L3 序号（**真病根/单一收敛点**）；② `core/src/policy/engine.ts` 新增 **6b-2 档**（6b 后 6c 前，只为让审计**区分**「真标 L3」与「压根没标对」）；③ `vm-service/src/upstream-gate.ts` 未登记→`DELEGATION_REQUIRED`+合成 risk L3+信封 `unregistered:true`。
  **坑**：原以为「L3 已被 6d 覆盖，只需改闸门前置短路」，实测 `RISK_ORDER[未知值]=undefined` 且 `undefined>=0`=false ⇒ `''`/`'unknown'`/`'l2'` **全部放行**（真 fail-open，「忘填 risk」比「填 L3」更自由）。⇒ **别因「逻辑上已覆盖」跳过实测非规范输入**。锚点 `tests/unit/step36-risk-grading.test.js`(19 条)，五组突变全抓。
- **★ 三向判别（判「闸门真生效」唯一充分形态）**：① L2 `agent_browser_eval`→`DELEGATION_REQUIRED`；② 低风险 `agent_browser_get_title`→**原始上游结构** `{exitCode,response,success}` 且**无** `code/matchedRule`（证真执行未误伤）；③ 未知工具→`DELEGATION_REQUIRED`+`risk:L3`+`unregistered:true`。三条 `matchedRule` 必须互不同——**只验 ① 分不清「按风险分级」与「另一种全拒」**。
- `CorePolicyEngine` 是**类**：`new CorePolicyEngine({registry,config}).evaluate({capabilityId,params,risk,approved})`。VM 直连探针 `curl -X POST http://127.0.0.1:18443/mcp/browser -H 'Content-Type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"…","arguments":{}}}'`。

## 发版与推送（不看必卡）
- **★★ 必须推满 4 端点（2 owner × 2 托管）**：`deploy.sh` 的**分发权威仓是 `sanway-tech/...`，不是 `athronix/...`**（`download-verify.sh:13,17`）。只推 athronix ⇒ 发版「成功」但部署取包 404。补齐 `publish-release.mjs --repo sanway-tech/workbuddy-virtual-win-plugin --apply --mirror-gitee`。
- **本仓 `gitee` remote=`athronix/...`**，而 `~/.workbuddy/git-ssh.sh` 的 `*gitee.com*` 固定用 `id_ed25519_gitee`(=sanway-tech) ⇒ 必 `Access denied`。**本仓推送显式 `-c core.sshCommand="ssh -i ~/.ssh/id_ed25519 -o IdentitiesOnly=yes …"`**（`id_ed25519`=athronix）。**不改全局脚本**（sanway 仓需要它）。
- **GitHub**：SSH 钥/gh token/`GITHUB_PAT` 全是 athronix(无 push)；**★ 2026-11-30 起 GitHub sanway 已改用专用 SSH 钥 `id_ed25519_github_sanway`（实测 `Hi sanway-tech!` + 实推成功），不再需要 token 绕法**。旧 token 路径（`GITHUB_PAT_SANWAY_TECH`→HTTPS+临时 store+`GIT_CONFIG_GLOBAL`）保留作为兜底。
  - 分流规则在 `~/.workbuddy/git-ssh.sh`：`*github.com*sanway-tech*` → `id_ed25519_github_sanway`（**必须排在 `*github.com*` 之前**，case 首个匹配即停）；`*github.com*` → `id_ed25519_github`(=athronix)；`*gitee.com*` → `id_ed25519_gitee`(=Gitee 侧 sanway)；其余 → `id_ed25519`。仓库已加 remote `gh-sanway` + `core.sshCommand` 指向该脚本。
  - **★ 两个必踩（token 兜底路径才会遇到）**：① **git 2.55 的 `credential-store` 只认 URL 格式**（`https://user:tok@host`），手写 `protocol=/host=/username=/password=` 多行老格式 **`get` 返回 rc=0 但零输出**，push 报 `could not read Username` —— 必须用 `printf … | git -c credential.helper="store --file=$D" credential approve` 让 git 自己写；用 `cut -d= -f1` 看不到 `protocol=` 就是格式错了。② **`ERROR: Permission to … denied to athronix` 不是权限问题**，是 `insteadOf` 把 HTTPS 改写成了 SSH（只加 `-c credential.helper` 不够，**必须 `GIT_CONFIG_GLOBAL=<干净配置>`**，里面只放 helper + `taskPass =`）。换干净配置后 3 秒完成，此前 4 次全 SSL eof。
- **Gitee attach_files 不吃 `?access_token=`**(40001)，**必须 `-F access_token=<tok>`**；create release 两种都行。`/tags/{tag}` 单条 API 对含大写 tag 返回 **HTML 404** ⇒ 核 tag 用 `ls-remote`。
- **发布面铁律 I-38.11**：`tag ≠ release ≠ 资产` 三个独立对象，`ls-remote` 见 tag **不能证** release 在。必须 `curl -r 0-0` 逐端点取 code(200/206/404)+远端 `.sha256` 逐字节比。`000`≠`404`（前者连通性，可用 API `Accept: application/octet-stream` 走 302 二次证）。
- **`credentials.env` 键名已修**：`GITHUB_PAT_SANWAY_TECH`/`GITEE_PAT_SANWAY_TECH`/`GITHUB_GRAINED_PAT_SANWAY_TECH`（原带连字符，shell 无法 source ⇒ 三个 token 从未加载）。⚠**不加 `export`**（`gitee_publish.py:37` 是 `^\s*KEY\s*=`，加了静默断链）；⚠权限 `660` **绝不 chmod 600**（会锁死自己），改写保留原 mode。

## 十二条红线
1. **绝不**自启 VM/guest 重启。
2. 通道后端默认必须 `auto`；退化 `key` ⇒ `rc=124`+假 `NO_CHANNEL`。
3. `ps-run.sh` 载荷**纯 ASCII**（中文注释也算）；违规=「~1.6s 零输出」，易当成功。正确形态 `VM_HOST=.. VM_USER=.. bash scripts/ps-run.sh <f.ps1>`（无 `-FilePayload`；不设 `VM_HOST` 只打提示但 `rc=0`）。`vm-conn.sh` 必须 `bash`，`sh` 语法错。
4. 载荷 UTF-8 **无 BOM**、首行禁 `#requires`；`ps-run.sh` **无 `-File`**。
5. **传输≠载荷预算**：`VM_SSH_TIMEOUT`(25s) 只管连接，载荷 `VM_PS_TIMEOUT`(180s)；rc=124+零输出先量耗时。
6. **`health=200` 不是通道判据**（长连口径），须 ping+裸 TCP banner 三段取证。
7. `deploy.sh` 装 **release tag 的包**，非工作区源码 ⇒ 改码**先发版**；无 `--dry-run`。**推论：探针全通 ≠ 改动已生效** —— 先比 VM 侧 `dist` MTIME 晚于改动时间 + 核新符号在 dist 中。**只改工作区不发版 = 真机没这些代码**。
8. 门禁假绿四类：查子串/查次数/查注释(`strip_comments`)/**同一行多分支复用**（local/release 都有 `unlinkSync` 时位置断言必假绿）→ 断言收进目标函数体按相对偏移比。**反向假红**：grep 常量值可能查错文件（engine 只引用常量名，字面量在 `bridge.ts`）、命中可能是注释。
9. 鸿蒙 `/tmp` 只读（`curl -o` 报 23，像网络问题）→ 即弃用 `${TMPDIR:-$HOME/wbtmp}`；**长期留的回滚记录必须 `$HOME/wbtmp` 优先**（`TMPDIR`=`el2/base/cache`，清缓存整目录回收）；git 不在 PATH，用 `$HOME/.harmonybrew/opt/git/bin/git`；`rm` 被 safe-bin shim 拦 → 用 `node -e 'fs.unlinkSync(..)'`。
10. **symlink 陷阱**：`~/.workbuddy/skills/<name>` 为软链时 `cp -r` 备份的是链接、覆盖写穿源仓 → 先 `readlink` 再删链重建（`install.sh` 唯一入口）。
11. **★「push 假成功」**：push 打了 `..main -> main` **也可能远端没变**（实测双端停旧版而本地 `ahead 9`）。⇒ **凡「已推送」必须用与 push 无关的第二通道读远端 SHA**。**不可接受**：只看 push 输出、只看 `branch -vv` 跟踪引用。**硬信号**：`branch -vv` 出现 `ahead N` ⇒ 没推上去。
12. **共享凭据三原则**：①改前 grep 所有读取实现的正则（export 会断链）；②键名只 `[A-Za-z_][A-Za-z0-9_]*`；③权限 `660` 不改，`writeFileSync(..,{mode:st.mode&0o777})` 保原 mode。

## 门禁与工程纪律
**已清零**：`--quick` 16 件 322/322；全量 145 文件 `FAILED_FILES=0`/`TOTAL_FAIL=0`/skip 2；`verify-claims` 17/17；`selfcheck` ALL_GREEN 37；`dep-lint` GREEN。原 5 红(`p8-probe-fresh`/`r19c-kn1-e-*`/`phase2-snapshot-truth`/`phase3-skill-claims-guard`)已按真因修掉，**再红=新回归**。判据只能逐条比失败清单，不能只看 VERDICT；全量单测必须 `npm run test:unit`；**判 tsc/测试成败不接管道**（`| tail` 让 rc 变成 tail 的）；判据数值从判据脚本读别抄台账（`deploy-5-verify.sh:148-150` 是 **≥10**）。
- **核验落点前先 `grep -rln <符号>`**：3.6b 在 `adapter-agent-workbuddy-llm`、4.3 在 `cli-agent-planner.ts`、2.4 在 `registry/unified.ts`、5.1 在 `delivery/connect-channel.mjs`。猜路径产生的 FAIL 是假红。
- **`tsc -b` 不能靠 mtime 判新旧**（按 tsbuildinfo 内容 hash 增量）；判「是否最新」跑 `tsc -b` 看报错。
- **写「符号出现 N 次」判据前先枚举谁还会命中**（import/注释/同名变量都能凑数；`gateAndExecute>=2` 曾被凑过，删光调用点仍 PASS）。

## 待办
- **★ V-NEXT（`11`+`12`）**：阶段 1 ✅ 删除（净删 1572 行/40 文件，`packages` 12→11）；阶段 2 半程 ✅（`contracts/src/unified.ts`+`registry/unified.ts`，表 112，24 绿）。**2.4 前须先解分层环**：desktop 白名单住 `vm-service`，而 `vm-service` 依赖 `@winvm/vm-capabilities` ⇒ 须下沉 `DEFAULT_DESKTOP_TOOL_ALLOWLIST` 到 `vm-capabilities/src/registry/` 或 `contracts`，**不得**在 vm-capabilities 硬编码 25 项。
- **架构复审 14 条**（`05-OPTIMIZATION-PLAN.md`）：第一批止血 A-1~A-5；硬依赖仅 A-2→B-1、A-4→B-5。
- **待 owner 拍板**：① 审批黑名单最小 4 条（`browser.meta.eval`/`desktop_launch` 直启 cmd·regedit/`system.power.control` shutdown·restart/`pathDenylist` 初值）——`CapabilityPolicy` 全可选且为空，「默认放开」=无防护；② `WINVM_DELEGATION_REQUIRED_POLICY` 是否删（`(c)` 收口的回滚保险，被 5 处文档当承诺面引用；折中=留键名+单分支+启动 WARN）；③ `INSTALL_PROMPT.md` 是否补 Gitee 双源（现 GitHub raw 单源，曾挂 6m47s）。
- 缺口：从零通道真·端到端演练未做；拆通道后 `WinRM 5985` 开放但脚本无引导路径。