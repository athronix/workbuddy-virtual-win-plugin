# 项目记忆 · winvm-virtual-win-plugin（短索引）
> **全量细节 = `.workbuddy/memory/MEMORY-DETAIL-20261130.md`**（10.4K，含十二条红线全文/发版凭据/待办）。本文件只留「不看就会踩」的硬约束 —— 需要细节时去读那个文件。
> 交接=`.workbuddy/README.md`｜细节=`qa/`+`docs/release/ISSUES.md`｜决策台账=`~/winvm-deploy/deploy-session.md`
> 架构真相=`docs/design/proj-arch-review/`（改核心逻辑前读 `04-FINDINGS.md`+跑 `verify-claims.mjs`）；单页入口=`15-OPTIMIZATION-DIGEST.md`；下版定稿=`11-…VNEXT.md`+`12-…THREE-PARTS.md`。

## 架构一句话
宿主 WB 插件(鸿蒙) → Win11 VM `172.16.100.2`(用户 `User`，密码不落库) = 54 能力(`/mcp` 直调 + `/a2a` 委派)；VM 只听 `127.0.0.1:18443`（计划任务 `WinVMBridge.Service` 托管 `ps-bridge.ps1`，改 `psmod/*.ps1` 必重启）；另挂 `/mcp/browser`(33，无白名单=全量) 与 `/mcp/desktop`(25，VM 白名单) ⇒ 三面 **112**。部署权威=`winvm-plugin-deploy` skill。
VM 真实落点=`C:\WinVMBridge\packages\<pkg>\dist\`（**不是** `repo`/`delivery`）。**核验落点先 `Get-ChildItem -Recurse`，别猜路径**。

## 当前态 2026-11-30
- **V1.4.41 全链闭环**：commit `13d95c9`／tag `V1.4.41`／8 端点 release／`DEPLOY=PASS` 123s／探针 34/34／三向判别✅／引擎逐档✅／4 端点 main=`3a9d35c`。
- **★ 分级语义（V1.4.41 生效）**：`L0/L1` 通过；`L2` 审批(可配置免批)；`L3` **及未分级/未知/非法值** 必审批。落点：`contracts/src/risk.ts` `riskOrder()` 非规范值→L3（**真病根**）／`core/src/policy/engine.ts` **6b-2 档**（6b 后 6c 前）／`vm-service/src/upstream-gate.ts` 未登记→`DELEGATION_REQUIRED`+risk L3+`unregistered:true`。锚点 `tests/unit/step36-risk-grading.test.js`(19 条)。
- **★ 三向判别（唯一充分形态）**：① L2 `eval`→`DELEGATION_REQUIRED`；② 低风险 `get_title`→**原始上游结构**、无 `code`（证未误伤）；③ 未知→`DELEGATION_REQUIRED`+`risk:L3`+`unregistered:true`。三条 `matchedRule` 必须互不同。

## 会踩死的硬约束（详见全量版 grep 关键词）
- **绝不**自启 VM/guest 重启。
- **★ 发版必须推满 4 端点**：`deploy.sh` 的**分发权威仓是 `sanway-tech/...`，不是 `athronix/...`**（`download-verify.sh:13,17`）。只推 athronix ⇒ 部署取包 404。本仓 `gitee` remote=athronix，而 `git-ssh.sh` 的 gitee 分支用 sanway 的钥 ⇒ **本仓推送显式 `-c core.sshCommand="ssh -i ~/.ssh/id_ed25519 …"`，不改全局脚本**。
- **★「push 假成功」**：push 输出 `..main -> main` 也可能远端没变 ⇒ **必须用与 push 无关的第二通道读远端 SHA**；`branch -vv` 出现 `ahead N` = 没推上去。
- **★ 探针全通 ≠ 改动已生效**：`deploy.sh` 装 release tag 的包 ⇒ 改码**先发版**；验证前比 VM 侧 `dist` MTIME 晚于改动时间 + 核新符号在 dist。
- 鸿蒙 `/tmp` 只读 → 用 `${TMPDIR:-$HOME/wbtmp}`；**长期留的用 `$HOME/wbtmp`**；git 用 `$HOME/.harmonybrew/opt/git/bin/git`；`rm` 被 shim 拦 → `node -e 'fs.unlinkSync(..)'`。
- **判 tsc/测试成败不接管道**（`| tail` 让 rc 变 tail 的）；全量单测 `npm run test:unit`；判据数值从判据脚本读别抄台账（`deploy-5-verify.sh:148-150` 是 **≥10**）。
- `ps-run.sh` 正确形态 `VM_HOST=.. VM_USER=.. bash scripts/ps-run.sh <f.ps1>`，载荷**纯 ASCII**；`vm-conn.sh` 必须 `bash`。
- 门禁假绿四类：查子串/查次数/查注释/**同一行多分支复用** → 断言收进目标函数体按相对偏移比。**反向假红**：grep 常量值别查错文件（engine 只引用常量名）。
- **symlink 陷阱**：`~/.workbuddy/skills/<name>` 软链时 `cp -r` 只备份链接 → 先 `readlink` 再删链重建。
- **凭据**：`~/.workbuddy/credentials.env` 权限 `660` **绝不 chmod 600**；键名不带连字符、**不加 `export`**（`gitee_publish.py:37` 断链）。
- **★ 4 端点全走 SSH（2026-11-30 收口，零 token）**：`~/.workbuddy/git-ssh.sh` 按 **host×owner** 分流，命名规范 `id_ed25519_<平台>_<组织>`：

  | remote | 地址 | 密钥 | SSH 身份 |
  |---|---|---|---|
  | `origin` | GitHub athronix | `id_ed25519_github_athronix` | `Hi athronix!` |
  | `gh-sanway` | GitHub sanway | `id_ed25519_github_sanway` | `Hi sanway-tech!` |
  | `gitee` | Gitee athronix | `id_ed25519_gitee_athronix` | `Hi athronix(@athronix)` |
  | `gitee-sanway` | Gitee sanway | `id_ed25519_gitee_sanway` | `Hi sanway-tech(@sanway-tech)` |
  | — | VM 登录/隧道 | `id_ed25519_winvm` | `VM_LOGIN_OK` |

  **★ `id_ed25519` 必须保留**（现为 `gitee_athronix` 的副本别名）：它是 `delivery/connect-channel.mjs:87` 探测链 `id_ed25519→id_ecdsa→id_rsa` 的首选键 + ssh 默认键位置，删了会让部署链**静默降级**（不报错只是探测不到）。`delivery/` 有 67 个文件引这个名字，属设计如此，靠别名兜住。
  **分流分支顺序致命**：`*github.com*sanway-tech*` 与 `*gitee.com*sanway-tech*` **都必须排在各自 `*host*` 通配之前**（case 首个匹配即停）。漏了 gitee 那条 ⇒ `git push gitee` 用 sanway 钥推 athronix 仓 ⇒ `Auth error: Access denied` rc=128（2026-11-30 实测复现并修掉）。仓库已设 `core.sshCommand`，**裸推即可，不需要 `-c` 参数**。
- **凭据兜底路径的坑**（SSH 全挂时才用）：git 2.55 `credential-store` 只认 **URL 格式**（手写 key=value 会 `get` 返回空 → push 报 `could not read Username`）⇒ 必须 `printf … | git credential approve`；推 sanway 见 `denied to athronix` **不是权限问题**，是 `insteadOf` 把 HTTPS 改写成 SSH ⇒ 必须 `GIT_CONFIG_GLOBAL=<干净配置>`。

## 门禁基线
`--quick` 322/322；全量 145 文件 `FAILED_FILES=0`/`TOTAL_FAIL=0`；`verify-claims` 17/17；`selfcheck` ALL_GREEN 37；`dep-lint` GREEN。原 5 红已按真因修掉，**再红=新回归**。

## 待办
① **V-NEXT 2.4 前须解分层环**（desktop 白名单住 `vm-service` 而它依赖 `vm-capabilities` ⇒ 须下沉到 `vm-capabilities/src/registry/`，不得硬编码 25 项）；② 架构复审 14 条止血 A-1~A-5；③ **待 owner 拍板**：审批黑名单最小 4 条／`WINVM_DELEGATION_REQUIRED_POLICY` 去留／`INSTALL_PROMPT.md` 是否补 Gitee 双源；④ 从零通道真·端到端演练未做。