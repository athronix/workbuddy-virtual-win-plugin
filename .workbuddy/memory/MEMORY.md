# 项目长期记忆 · winvm-virtual-win-plugin（索引）
> 全量版=`MEMORY-full-20261120-1300.md`；交接=`.workbuddy/README.md`；细节=`docs/archive/`、`qa/`、`docs/release/ISSUES.md`；决策台账=`~/winvm-deploy/deploy-session.md`。
> **架构真相=`docs/design/proj-arch-review/`**：改核心逻辑前读 `04-FINDINGS.md` + 跑 `verify-claims.mjs`（17/17）。**单页入口=`15-OPTIMIZATION-DIGEST.md`**（回答「优化了什么/做到哪」先读它；`05`/`10` 是过程稿不必读）。下一版定稿=`11-ARCHITECTURE-VNEXT.md`+`12-DEPLOYMENT-THREE-PARTS.md`（`11` 已取代 `05` 的 B-1）。

## 一句话架构
宿主 WB 插件（鸿蒙）→ Win11 VM `172.16.100.2`（用户 `User`，密码不落库）= 54 能力 / `/mcp` 直调 + `/a2a` 委派；VM 服务只听 `127.0.0.1:18443`（计划任务 `WinVMBridge.Service` 托管 `ps-bridge.ps1`，改 `psmod/*.ps1` 必重启）；另挂 `/mcp/browser`(33，**无白名单=全量**) 与 `/mcp/desktop`(25，VM 侧白名单；上游共 75) 两 stdio 上游，**共用同一条隧道只差 path**。⇒ 三面合计 **112**。部署权威 = `winvm-plugin-deploy` skill。

## 当前态（2026-11-30）
- **V1.4.41 已全链闭环**（commit `13d95c9` / tag `V1.4.41` / 8 端点 / `DEPLOY=PASS` 123s / 探针 34/34 / 三向判别 ✅ / VM 引擎逐档实证 ✅）。上一版 V1.4.40 亦闭环。
- **★★ 分级语义（owner 裁定，V1.4.41 起生效）**：`L0/L1` 通过；`L2` 审批（可依配置免批）；`L3` **及未分级/未知/非法值** 必审批。
  三处落点：`contracts/src/risk.ts`（`riskOrder()` 非规范值→L3 序号，**真病根**）/ `core/src/policy/engine.ts` 新增 **6b-2 档**（6b 后、6c 前）/ `vm-service/src/upstream-gate.ts`（未登记→`DELEGATION_REQUIRED`+合成 risk L3+信封 `unregistered:true`）。
  **坑**：改前以为「L3 已被 6d 覆盖，只需改闸门前置短路」，实测 `RISK_ORDER[未知值]=undefined`、`undefined>=0` 为 false ⇒ `''`/`'unknown'`/`'l2'` **全部直接放行**（真 fail-open）。⇒ **别因「逻辑上已覆盖」跳过实测非规范输入**。
  锚点 `tests/unit/step36-risk-grading.test.js`（19 条），五组突变全被抓。
- **★★ 发版必须推满 4 个端点（2 owner × 2 托管）**（2026-11-30 实证）：`deploy.sh` 的**分发权威仓是 `sanway-tech/...`，不是 `athronix/...`**（`download-verify.sh:13`）。只推 `athronix` ⇒ 发版「成功」但部署取包 404。补齐：`publish-release.mjs --repo sanway-tech/... --apply --mirror-gitee`。
  - **本仓 `gitee` remote 指向 `athronix/...`**，而 `git-ssh.sh` 的 gitee 分支固定用 `id_ed25519_gitee`（= sanway-tech 身份）⇒ 推 athronix 仓必 `Auth error: Access denied`。**本仓 gitee 推送须显式 `-c core.sshCommand="ssh -i ~/.ssh/id_ed25519 ..."`**（`id_ed25519` = athronix）。不要改全局脚本（sanway-tech 仓还需要它）。
  - sanway-tech 用 HTTPS + `credentials.env` 的 `GITHUB_PAT_SANWAY_TECH`/`GITEE_PAT_SANWAY_TECH` + 临时 store 文件 + `GIT_CONFIG_GLOBAL=<干净配置>`。用完删凭据文件。
  - **Gitee `/repos/{o}/{r}/tags/{tag}` 单条 API 对含大写 tag 返回 HTML 404** ⇒ 核验 tag 必须用 `ls-remote`，别用该 API 判缺席。
- **★ 上游闸门三向判别（判「闸门真生效」的唯一充分形态）**：① L2 `agent_browser_eval`→`DELEGATION_REQUIRED`；② 低风险 `agent_browser_get_title`→**原始上游结构** `{exitCode,response,success}` 且**无** `code/matchedRule`（真执行未误伤）；③ 未知工具→`DELEGATION_REQUIRED`+`risk:L3`+`unregistered:true`。三条 `matchedRule` 必须互不相同。**只验 ① 无法区分「按风险分级」与「另一种全拒」**。
  - VM 上直连：`curl -X POST http://127.0.0.1:18443/mcp/browser -H 'Content-Type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"...","arguments":{}}}'`（`/health`=200，隧道在）。
  - **VM 侧真实落点 = `C:\WinVMBridge\packages\<pkg>\dist\`**（不是 `C:\WinVMBridge\repo`，也不在 `delivery`）。计划任务 `WinVMBridge.Service` 的 WD = `C:\WinVMBridge\packages\vm-service\dist`。**核验落点先 `Get-ChildItem -Recurse`，别猜路径**（本轮猜错两次白跑两轮）。
- **★ 发布面铁律（I-38.11）**：`tag ≠ release ≠ 资产` 是三个独立对象；`ls-remote` 看到 tag **不能证明** release 存在。必须 `curl -r 0-0` 逐端点取 http_code（200/206/404）+ 远端 `.sha256` 逐字节比对。补齐：`publish-release.mjs --repo <owner/repo> --apply --mirror-gitee`（走 HTTPS API，不吃 SSH 权限）。
- **✅ `credentials.env` 键名已修**：`GITHUB_PAT_SANWAY_TECH` / `GITEE_PAT_SANWAY_TECH` / `GITHUB_GRAINED_PAT_SANWAY_TECH`（原带连字符，shell 无法 source ⇒ 三个 token 从未加载）。
  ⚠ **不加 `export` 前缀**：`publish-release.mjs:77` 兼容 `(?:export\s+)?`，但 `gitee_publish.py:37` 是 `^\s*KEY\s*=`，加了静默断链。
  ⚠ 权限 **`660`**（组 `file_manager` 可读），**绝不 chmod 600**（会锁死自己）；改写保留原 mode。
- **★ 判据数值从判据脚本读**，别抄台账（`deploy-5-verify.sh:148-150` 是 **≥10**，台账曾误写 9）。
- ⚠ `deploy/skills/winvm-plugin-deploy` 是**指向** `~/Documents/projects/skills/winvm-plugin-deploy` 的 symlink（红线 10），改技能只改源码仓一处。
- v2.5.9 零配置上手（默认 IP/User/无密码 + `~/.winvm-pass` 存在才生效 + 全仓禁裸 `/tmp`）；v2.6.2/2.6.3 安装链（`install.sh` 默认装 release 包，`--from-local` 才 symlink）。

## 推送凭据（不看必卡）
- **Gitee**：必须 `id_ed25519_gitee`（= sanway-tech）。`id_ed25519` 在 Gitee 是 athronix，推 sanway-tech 仓必 `Access denied`。`~/.workbuddy/git-ssh.sh` 已修。
- **GitHub**：SSH 钥/gh token/`GITHUB_PAT` **全是 athronix（无 push）**；唯一能推 sanway-tech 的是 `GITHUB_PAT_SANWAY_TECH` → HTTPS + 临时凭据文件 + `GIT_CONFIG_GLOBAL=<干净配置>`（`~/.gitconfig` 的 `insteadOf` 会把 HTTPS 静默改写成 SSH；`-c core.sshCommand=` 传空值会 `fatal: unable to fork`）。GitHub 常 `Could not connect`(65s) ⇒ **重试循环 + `ls-remote` 比对 HEAD**。
- **Gitee attach_files** 不吃 `?access_token=`（报 40001），**必须 `-F access_token=<tok>`**；create release 两种都行。

## 十二条红线
1. **绝不**自启 VM/guest 重启。
2. 通道后端默认必须 `auto`；退化 `key` ⇒ `rc=124` + 假 `NO_CHANNEL`。
3. `ps-run.sh` 载荷**纯 ASCII**（中文注释也算）；违规表现「~1.6s 零输出」，极易当成功。
4. 载荷脚本 UTF-8 **无 BOM**、首行禁 `#requires`；`ps-run.sh` **无 `-File`**。
5. **传输预算 ≠ 载荷预算**：`VM_SSH_TIMEOUT`(25s) 只管连接，载荷走 `VM_PS_TIMEOUT`(180s)；rc=124+零输出先量耗时。
6. **`health=200` 不是通道判据**（长连口径），须 ping + 裸 TCP banner 三段取证。
7. `deploy.sh` 装的是 **release tag 的包**，不是工作区源码 ⇒ 改完码**先发版**；无 `--dry-run`。
   **推论**：**探针全通 ≠ 改动已生效**。验证前比对 VM 侧 `vm-service/dist/server.js` MTIME 晚于本轮改动，并核验新符号是否在 dist（`gateAndExecute`/`gateway.js`/`winvm-browser`）。**只改工作区不发版 = 真机上完全没有这些代码**。归因按真实落点包写。
8. 门禁假绿四类：查子串 / 查次数 / 查注释（`strip_comments` 剥注释）/ **同一行代码多分支复用**（local/release 都有 `unlinkSync` 时位置断言必假绿）→ 断言收进目标函数体按相对偏移比。
9. 鸿蒙 `/tmp` 只读（`curl -o` 报 23，像网络问题）→ 跑完即弃用 `${TMPDIR:-$HOME/wbtmp}`；**需长期留的回滚记录必须 `$HOME/wbtmp` 优先**（`TMPDIR`= `el2/base/cache`，清缓存整目录回收）；git 不在 PATH，用 `$HOME/.harmonybrew/opt/git/bin/git`。
10. **symlink 陷阱**：`~/.workbuddy/skills/<name>` 为软链时 `cp -r` 备份的是链接、覆盖写穿源仓 → 先 `readlink` 再删链重建（`install.sh` 唯一入口）。
11. **★「push 假成功」**：`git push` 打了 `..main -> main` **也可能远端没变**（实测技能仓双端停在旧版、本地 `ahead 9`）。⇒ **凡「已推送」必须用与 push 无关的第二通道读远端 SHA**（Gitee/GitHub API、对端独立 `ls-remote`）。**不可接受**：只看 push 输出、只看 `git branch -vv` 跟踪引用。**零成本硬信号**：`branch -vv` 出现 `ahead N` ⇒ 没推上去。
12. **共享凭据文件三原则**：① 改前 grep 所有读取实现的正则（export 前缀会断链）；② 键名只能 `[A-Za-z_][A-Za-z0-9_]*`；③ 权限 `660` 不改，`writeFileSync(...,{mode:st.mode&0o777})` 保留原 mode。

## 门禁与基线
**2026-11-25/26 已清零**：`--quick`=16 件 322/322 `GREEN`；全量=145 文件 `FAILED_FILES=0` / `TOTAL_FAIL=0` / skip 2；`verify-claims` 17/17；`selfcheck` ALL_GREEN 37；`dep-lint` GREEN。
原基线 5 红（`p8-probe-fresh`/`r19c-kn1-e-mutation`/`r19c-kn1-e-shape`/`phase2-snapshot-truth`/`phase3-skill-claims-guard`）已按真因修掉，**再红 = 新回归**。判据只能逐条比对失败清单，不能只看 VERDICT。全量单测必须 `npm run test:unit`。

## 三条工程纪律（自踩总结）
- **核验落点前先 `grep -rln <符号>`**，别按「逻辑上应该在哪」猜（3.6b 在 `adapter-agent-workbuddy-llm`、4.3 在 `cli-agent-planner.ts`、2.4 在 `registry/unified.ts`、5.1 在 `delivery/connect-channel.mjs`）。猜路径产生的 FAIL 是假红。
- **`tsc -b` 不能靠 mtime 判新旧**：按 tsbuildinfo 内容 hash 增量，内容未变不重写 dist。判「是否最新」跑 `tsc -b` 看报错。
- **写「符号出现 N 次」判据前先枚举谁还会命中**：import、注释、同名变量都能凑数（`gateAndExecute >= 2` 曾被 import + 注释凑过，删光调用点仍 PASS）。

## 待办
- **★ V-NEXT（`11`+`12`）**：阶段 1 ✅ 删除（净删 1572 行/40 文件）；阶段 2 半程 ✅（`contracts/src/unified.ts` + `registry/unified.ts`，表 112）。**2.4 动工前须先解分层环**：desktop 白名单住 `vm-service`，而 `vm-service` 依赖 `@winvm/vm-capabilities` ⇒ 须把 `DEFAULT_DESKTOP_TOOL_ALLOWLIST` 下沉到 `vm-capabilities/src/registry/`，不得在 vm-capabilities 硬编码 25 项。
- **架构复审 14 条**（`05-OPTIMIZATION-PLAN.md`）：第一批止血 A-1~A-5；硬依赖仅 A-2→B-1、A-4→B-5。
- **待 owner 拍板**：① 审批黑名单最小 4 条（`browser.meta.eval` / `desktop_launch` 直启 cmd/regedit / `system.power.control` shutdown/restart / `pathDenylist` 初始值）——当前 `CapabilityPolicy` 全字段可选且为空，「默认放开」= 无防护；② `WINVM_DELEGATION_REQUIRED_POLICY` 是否删（它是 `(c)` 收口的回滚保险，被 5 处文档当承诺面引用；折中=留键名+单分支+启动 WARN）；③ `INSTALL_PROMPT.md` 是否补 Gitee 双源。
- 缺口：从零通道真·端到端演练未做；拆通道后 `WinRM 5985` 开放但脚本无引导路径。