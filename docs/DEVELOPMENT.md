# DSH 插件开发与发布完全手册

以 `dsh-trip-planner` 为实例，从零到上架的完整操作手册。
每条命令都在本机验证过；每个「坑」都是真实遇到过并已解决的。

---

## 目录

0. [一次性准备](#0-一次性准备)
1. [理解插件结构](#1-理解插件结构)
2. [分支模型](#2-分支模型)
3. [日常开发循环](#3-日常开发循环)
4. [本地验证与安装](#4-本地验证与安装)
5. [CI 在把关什么](#5-ci-在把关什么)
6. [发版流程](#6-发版流程)
7. [上架 awesome 目录](#7-上架-awesome-目录)
8. [可选：发布到 npm](#8-可选发布到-npm)
9. [故障排查对照表](#9-故障排查对照表)
10. [速查卡](#10-速查卡)

---

## 0. 一次性准备

### 0.1 工具链

```sh
node -v        # 需要 ^22.19.0 || >=24.0.0（package.json 的 engines.node）
npm -v
git --version
ssh -V         # 需要 OpenSSH 8.4+（Windows 自带 9.5p1 即可）
```

### 0.2 生成**账号级** SSH 密钥（重要）

```sh
ssh-keygen -t ed25519 -b 4096 -C "你的GitHub用户名" -f ~/.ssh/id_ed25519_account -N ""
```

> **为什么必须是账号级、不能用 deploy key**
> deploy key 只能推**绑定的那个仓库**。如果只把它当账号 key 用，推别的仓库会报
> `Permission denied to deploy key`。
> **同一把钥匙不能既是 deploy key 又是账号 key** —— GitHub 会按 deploy key 处理。
> 所以：一把专用于账号，一把（可选）用于特定仓库。

配置 `~/.ssh/config`（Windows 是 `C:\Users\<你>\.ssh\config`）：

```sshconfig
Host github.com
    HostName ssh.github.com
    Port 443
    User git
    IdentityFile ~/.ssh/id_ed25519_account
    IdentitiesOnly yes
    ServerAliveInterval 30
```

> **端口 443**：很多公司网络/代理会封 22 端口。`ssh.github.com:443` 是 GitHub 官方支持的等价入口。

添加公钥到 GitHub：

1. 打开 **https://github.com/settings/ssh/new**
   > ⚠️ **`/settings/keys/new` 会 404**，GitHub 已改成 `/settings/ssh/new`。
   > 也可从 https://github.com/settings/keys 列表页点右上角 **New SSH key**。
2. Title 随意（例如 `my-windows`），Key 粘贴 `~/.ssh/id_ed25519_account.pub` 的内容
3. 点 **Add SSH key**

验证（**必须是 `Hi <用户名>!`，不是 `Hi owner/repo!`**）：

```sh
ssh -T git@github.com
# ✅ Hi ksj1995! You've successfully authenticated, but GitHub does not provide shell access.
# ❌ Hi ksj1995/dsh-trip-planner!  ← 这是 deploy key，推别的仓库会被拒
```

### 0.3 克隆仓库

```sh
git clone git@github.com/<owner>/<repo>.git
cd <repo>
```

---

## 1. 理解插件结构

DSH 插件是 **Cordis bundle**，分两半：

| 半边 | 文件 | 跑在哪 | 干什么 |
|---|---|---|---|
| **Host** | `index.js` | DSH 进程 | 注册 skill、暴露服务 |
| **Client** | `client.js` | 浏览器 | 渲染面板 UI |

`package.json` 里的清单：

```jsonc
{
  "dsh": {
    "bundle": { "patch": "./cordis.patch.yml" },   // ← 必须有，否则不可安装
    "client": { "platform": "web", "inject": [...] }
  }
}
```

`cordis.patch.yml`（仓库根目录）声明要挂载的行：

```yaml
- insert:
    - id: travel-planner          # 行 id，profile 补丁按它定位
      name: 'dsh-trip-planner'     # ← 必须等于包名！
```

### 三条铁律

1. **loader 的 module id 必须等于包名**
   `build/build-client.mjs` 里 `window.__ModuleLoader__.load({ id: 'dsh-trip-planner' })`。
   不一致时 **loader 会静默失败**，表现为面板一片空白、控制台无报错。

2. **`cordis.patch.yml` 里的 `name` 必须等于包名**
   改名时最容易漏掉这里 → 症状是
   `Cannot find package '@local/old-name' imported from .../.dsh/profiles/xxx`。

3. **客户端产物 `client.js` 必须提交进仓库**
   用户从 GitHub 安装时**不会执行构建**，所以产物必须随仓库走。
   CI 会重新构建并逐字节比对，防止产物与源码脱节。

### 目录结构

```
index.js                  Host 半
client.js                 客户端产物（预构建，已提交）
cordis.patch.yml          装载行
package.json              身份 / 清单 / engines.dsh / publishConfig
skills/<name>.md          skill 正文
locale/{en,zh}.json       面板元数据
assets/                   icon-180.png（市场卡片）、screenshot-1.png
docs/                     详情页、截图、RELEASING.md、本文件
market/data/plugins/      awesome 目录的 PR 条目
build/                    构建流水线（真实源码在这里）
.github/workflows/        ci.yml、release.yml
```

`build/` 里的真实源码：

| 文件 | 作用 |
|---|---|
| `entry.jsx` | Arco Design 面板组件 |
| `logic.mjs` | 纯逻辑：字典、年龄计算、提示词生成、存储 |
| `arco-css.mjs` | 把 Arco 样式过滤成只剩 `.arco-*` 规则 |
| `build-client.mjs` | 把 esbuild 产物包成 `client.js` |
| `test-logic.mjs` | 单元测试 |
| `harness-ui.mjs` | jsdom 里真实驱动面板的交互测试 |
| `check.mjs` | 断言没有全局 CSS 重置泄漏 |
| `preflight.mjs` | 发包前的 31 项检查 |
| `check-market-entry.mjs` | 校验市场条目是否符合规则 |
| `make-index.mjs` | 生成 format-1 市场索引 |

> 根 `package.json` 是**发布物**；`build/package.json` 是**工具链**，不进 tarball。
> 两者独立安装：`npm --prefix build install`。

---

## 2. 分支模型

```
develop  ──── 日常开发，功能合并到这里 ──┐
   │                                     │  发版时 merge
   ▼                                     ▼
release  ──── 推这里即发版 ──> tag + GitHub Release + 市场索引
   │
   └── 发版后流水线自动同步 main 与 develop
```

| 分支 | 放什么 | 推上去会发生什么 |
|---|---|---|
| `develop` | 日常开发 | 只跑 CI |
| `release` | 下一个版本的代码 | 跑 CI **+ 完整发版** |
| `main` | 已发布的代码 | 只跑 CI |

另有**流水线自动写、永远不要手改**的分支：

| 分支 | 内容 | 用途 |
|---|---|---|
| `market-index` | `index/index.json` | format-1 市场索引，给 Discover 用 |
| `ci-logs` | `logs/ci-*.log` + `logs/release-*.log` | CI 与发版日志，不用 API 也能读 |

> ⚠️ **两个流水线写同一个 `ci-logs` 分支，但写的文件不同**
> （CI 写 `logs/ci-*`，发版写 `logs/release-*`），互不覆盖。
> 曾经两个流水线都 `--force` 推同一个分支，结果谁后推谁覆盖谁，
> 发版日志永远停在上一轮。现在共用 `scripts/publish-log.sh`：
> 它先重新 fetch 再提交，冲突时自动重试。**别改回 `--force`。**

---

## 3. 日常开发循环

```sh
git checkout develop
git pull

# 改代码（真实源码在 build/ 下）

npm --prefix build install        # 首次或依赖变动后
npm --prefix build run bundle     # 重建 client.js  ← 改完必做
npm --prefix build run check      # lint + 单元测试 + jsdom 交互测试
```

### `bundle` 与 `check` 分别做什么

| 命令 | 内容 |
|---|---|
| `npm --prefix build run bundle` | esbuild 打包 → `build/arco.bundle.cjs` → 拼装成根目录的 `client.js` |
| `npm --prefix build run lint` | ESLint（**开了 `no-undef`** —— 这是防白屏的关键） |
| `npm --prefix build run test` | `test-logic.mjs` + `harness-ui.mjs` |
| `npm --prefix build run check` | 上面三样 + `check.mjs`（CSS 安全） |

### 提交前自检清单

```sh
npm --prefix build run check                 # 全套测试
node build/preflight.mjs                     # 发包前检查
node build/check-market-entry.mjs            # 市场条目规则
git status                                   # client.js 必须一起提交
```

**`client.js` 必须和源码一起提交** —— CI 会重跑构建并逐字节比对，不一致直接红叉。

### 提交与推送

```sh
git add -A
git commit -m "feat: <简短的祈使句>"
git push origin develop
```

提交信息风格：

```
feat:      新功能
fix:       修 bug
ci:        工作流改动
chore:     杂务
docs:      文档
```

---

## 4. 本地验证与安装

### 装到自己机器上试用

```sh
dsh plugin --profile <profile名> add github:<owner>/<repo>
```

装的是 **GitHub 上的版本**（不是本地目录），所以推送后就能立刻在应用里验证。

其它方式：

```sh
# 从本地目录（开发中用）
dsh plugin --profile <profile名> add <本地路径>

# 从 Release 下载预构建包
# https://github.com/<owner>/<repo>/releases/latest
```

安装后需要**重启 DSH**。

### 验证装好了

```sh
# 1. profile 的依赖里应该是 github: 或版本号，不是 link:
node -e 'console.log(require(process.env.DSH_HOME+"/profiles/<profile>/package.json").dependencies["<包名>"])'

# 2. 文件都在
ls "$DSH_HOME/profiles/<profile>/node_modules/<包名>"

# 3. profile 的 bundles 里有你的包
node -e 'console.log(require(process.env.DSH_HOME+"/profiles/<profile>/package.json").dsh.profile.bundles)'
```

### 排查安装失败

```sh
# 看 profile 的装载日志
grep -rn "<你的包名>" "$DSH_HOME/profiles/<profile>/.plugin-manager/logs/" | tail -20
```

---

## 5. CI 在把关什么

`.github/workflows/ci.yml` 在 `develop` / `main` / `release` 上跑，以及对它们的 PR 跑：

```
装依赖 → 重建 client.js → 校验产物与提交一致 → lint → 测试
  → 预检 → 校验市场条目 → dry-run 打包
```

**关键一步**：

```yaml
- name: Verify the committed bundle matches the build
  run: |
    if ! git diff --quiet -- client.js; then
      echo "::error::client.js differs from a fresh build."
      exit 1
    fi
```

这保证**发布的产物永远不会和源码脱节**。

---

## 6. 发版流程

### 6.1 准备

```sh
git checkout release
git merge develop              # 把 develop 上已验证的改动并进来
npm version patch              # 或 minor / major
```

> `package.json` 的 `version` 是 **tag 的唯一来源**。别手动打 tag。

### 6.2 提交并推送

```sh
git commit -am "chore: release v$(node -p "require('./package.json').version")"
git push origin release
```

### 6.3 流水线自动做的事

```
1  装构建依赖，重建 client.js
2  校验产物与提交一致（不一致就红叉）
3  lint → 测试 → 预检 → 打包 (.tgz)
4  打 annotated tag v<version> 并推送
5  创建 GitHub Release，把 .tgz 作为附件
6  同步 main 与 develop（优先开 PR，被拒则直接推分支）
7  记录发布时间到 build/.publish-timestamp
8  重新生成 format-1 市场索引 → 推到 market-index 分支
9  发布构建日志 → 推到 ci-logs 分支（与 CI 日志同一个分支，不同文件；
   发日志前先 `git checkout -f "$GITHUB_SHA"`，因为上一步切到了 market-index 分支
```

### 6.4 验证发版成功

```sh
# 徽章
curl -sL "https://github.com/<owner>/<repo>/actions/workflows/release.yml/badge.svg" | grep -oE "<title>[^<]*</title>"

# tag 与 release
git ls-remote --tags origin
curl -sL -o /dev/null -w "tarball HTTP=%{http_code}\n" \
  "https://github.com/<owner>/<repo>/releases/download/v1.0.0/<包名>-1.0.0.tgz"

# 三个分支是否同步
git ls-remote --heads origin
```

### 6.5 同步 PR 的权限问题

流水线的「同步 main/develop」步骤**优先开 PR**（可留给人评审），
但开 PR 需要仓库设置里勾上 **Allow GitHub Actions to create and approve pull requests**
（Settings → Actions → General → Workflow permissions）。

没勾时 API 返回 403，流水线会**自动降级为直接推分支**。两种方式都能工作。

---

## 7. 上架 awesome 目录

[awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 是社区策展的目录，
本身也是 DSH 的 format-1 索引源。

### 7.1 前置条件

| 条件 | 怎么确认 |
|---|---|
| 仓库公开 | — |
| 仓库满 **1 天** | 创建时间超过 24 小时（**CI 自动检查**） |
| 有 `dsh-plugin` topic | 仓库首页右侧 About 面板 |
| `package.json` 声明 `dsh.bundle` | 有 `dsh.bundle.patch` 即可 |

加 topic：仓库首页 → About 面板 → **齿轮图标** → Topics 输入 `dsh-plugin` → Enter → Save。

### 7.2 准备条目文件

路径：`market/data/plugins/<owner>__<repo>.yml`

```yaml
url: https://github.com/ksj1995/dsh-trip-planner
name: ksj1995/dsh-trip-planner
category: ui
icon: https://raw.githubusercontent.com/ksj1995/dsh-trip-planner/main/assets/icon-180.png
tarball: https://github.com/ksj1995/dsh-trip-planner/releases/download/v1.0.1/dsh-trip-planner-1.0.1.tgz
description:
  en: 'Travel planner for DSH: configure the travel window, trip type, purpose, must-visit sights and traveler profiles in the sidebar, then apply it to the conversation for a detailed day-by-day itinerary.'
  zh: 'DSH 旅游规划插件：在侧栏配置出行时间区间、旅游类型、主要目的、必去景点与人员档案，一键应用到对话，生成逐日详细旅游计划。'
```

规则要点：

- 文件名必须是 `<owner>__<repo>.yml`，由 `url` 推出
- `url` 必须是 `https://github.com/owner/repo`
- `category` 取自官方列表（`agi` `ui` `usage` `theme` `model` `identity` `session`
  `memory` `tools` `wsl` `browser` `vision` `voice` `docs` `skill` `workflow`
  `git` `notify` `dev` `security` `remote` `market` `fun`）
- `description.en` 必填、单行、以句号结尾；含 `: ` 时要加引号
- `icon` 必须是 GitHub 托管的**位图**（png/jpg/webp），矢量图不收
- `tarball` 指向 GitHub Release 上的 `.tgz`（可选，但用了就不能发 npm）
- `description` 只说功能，不写营销词

### 7.3 本地自查

```sh
git clone https://github.com/awesome-dsh-plugin/awesome-dsh-plugin.git
cd awesome-dsh-plugin
npm ci
cp <你的>/market/data/plugins/<owner>__<repo>.yml data/plugins/
node scripts/generate-readme.mjs          # 生成 README（**不要提交 README 的改动**）
```

> **只加 yml、不改 README** 是被上游 CI 明确接受的常规做法（上游合并后自己重新生成）。
> 改了 README 就必须保证与生成结果**逐字节一致**，否则 CI 报
> `You committed README changes that do not match data/plugins/`。

> 顺带：生成的 README 里能看到你的条目，就说明条目本身合法。

### 7.4 提 PR

```sh
git checkout -b add/<repo>
git add data/plugins/<owner>__<repo>.yml
git commit -m "Add <owner>/<repo>"
git push origin add/<repo>
```

然后在网页上开 PR（标题/正文可预填）：

```
https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/compare/main...<owner>:<fork-repo>:<branch>?expand=1&title=...&body=...
```

正文用上游的 `pr-body.md` 清单模板：

```markdown
- [x] I added **one file** at `data/plugins/<owner>__<repo>.yml` — that single file is the whole submission.
- [x] My repo's `package.json` declares **`dsh.bundle`** (`dsh.bundle.patch: ./cordis.patch.yml`, plus `dsh.client` for the browser half).
- [x] My repo is at least **1 day old** — created <时间>.
- [x] `category: <分类>` — <为什么选它>.
- [x] Description states what the plugin does, no superlatives.
- [x] My repo has the `dsh-plugin` topic.

<一段准确描述插件做什么的正文>
```

**合并由维护者做，不要自己合并。**

### 7.5 上架后

条目会进入 awesome-dsh-plugin 目录和 [awesome-dsh-plugin.com](https://awesome-dsh-plugin.com)。
那个站点本身就是 format-1 索引，可以在 DSH 里直接加：

```
插件 → Discover → 索引源 → https://awesome-dsh-plugin.com/index.json
```

---

## 8. 可选：发布到 npm

> 除非需要 npm 的**自动版本更新提示**和**下载量统计**，否则不必发。
> awesome 目录里 47% 的条目根本没有 npm 包。

npm 现在要求 **账号 2FA** 或 **bypass 2FA 的 granular token**：

1. https://www.npmjs.com/settings/access-tokens/new
   - 类型 **Granular access token**
   - Package access **Read and write**（含 publish）
   - **Bypass 2FA** 勾上
   - 范围选 **All packages**
2. 仓库 **Settings → Secrets and variables → Actions → New repository secret**
   - name `NPM_TOKEN`，value 填 token
3. 流水线的 npm 步骤默认关闭，需要手动触发：
   **Actions → release → Run workflow** → 勾选 `publish_npm`

发版后 `package.json` 里 `publishConfig.registry` 决定发到哪个源，
**务必指向官方源**，不要受本机镜像设置影响：

```json
"publishConfig": { "registry": "https://registry.npmjs.org/" }
```

---

## 9. 故障排查对照表

### 插件相关

| 症状 | 原因 | 解决 |
|---|---|---|
| 面板一片空白，控制台无报错 | loader 的 module id ≠ 包名 | 检查 `build/build-client.mjs` 里的 `id:` |
| `Cannot find package '@local/old-name'` | `cordis.patch.yml` 里 `name` 没跟着改名 | 改成包名 |
| `require(...) missed the module table` | id 拼错 | 同上 |
| 宿主应用样式被搞乱 | Arco 的 normalize.css 泄漏 | `build/arco-css.mjs` 过滤 + `check.mjs` 断言 |
| 同一个表单在不同机器上生成不同语言的提示词 | 提示词语言取自模块加载时的 `navigator.language` | `buildPrompt(form, profiles, lang)` 支持显式传语言 |

### Git / GitHub 相关

| 症状 | 原因 | 解决 |
|---|---|---|
| `Permission denied (publickey)` | 密钥没注册 / 端口被封 | 走 `ssh.github.com:443` |
| `Permission to X.git denied to deploy key` | 用了 deploy key | 换**账号级**密钥 |
| `Hi owner/repo!` 而不是 `Hi username!` | 是 deploy key | 换账号级密钥 |
| `Key is weak...` | RSA < 3072 位 | 用 ed25519 |
| `could not read Username for 'https://github.com'` | HTTPS 没凭据 | 换 SSH 远程，或用 PAT |
| `/settings/keys/new` → 404 | GitHub 改了路径 | 用 **`/settings/ssh/new`** |
| 提交后 CI 报 `client.js differs from a fresh build` | 忘了重建或没提交产物 | `npm --prefix build run bundle` 后一起提交 |
| 两个流水线的日志互相覆盖 | 都用 `--force` 推同一个分支 | 共用 `scripts/publish-log.sh`，各写各的文件 |
| `git tag -a` 报 `unable to auto-detect email address` | runner 没有 git 身份 | checkout 后立刻 `git config user.name/email` |
| 上游 CI 长时间 `in progress` 但一步没跑 | **排队**，不是卡住 | 同批 PR 一起看；跑完后耗时 40+ 分钟很正常 |

### npm 相关

| 症状 | 原因 | 解决 |
|---|---|---|
| `ENEEDAUTH` | 没登录或没登录到官方源 | `npm login --registry=https://registry.npmjs.org/` |
| `403 ... Two-factor authentication or granular access token with bypass 2fa enabled is required` | 没有 2FA / 没有 bypass token | 开 2FA 或建 bypass token |
| `Public registration is not allowed` | 在 CNPM（淘宝镜像）注册 | 去 **npmjs.com** 注册；镜像只是只读副本 |
| `ERESOLVE could not resolve` | 依赖版本冲突 | 对齐版本（如 `@eslint/js@10` 配 `eslint@10`） |
| `npm whoami` 没输出 | 本机 npm shim 失效（路径含空格） | 改用 `npm.cmd` |

### 日志分支相关

| 症状 | 原因 | 解决 |
|---|---|---|
| 发版日志停在上一轮 | 两个流水线用 `--force` 推同一分支，后推的覆盖先推的 | 共用 `scripts/publish-log.sh`：各写各的文件，先 fetch 再提交，冲突自动重试 |
| 分支列表太长 | 每个流水线一个日志分支 | 合并成单个 `ci-logs`（不同文件不冲突） |

### 环境相关（本机实测）

| 症状 | 说明 |
|---|---|
| `api.github.com` 返回 403 rate limit | 共享代理 IP 池被限流；**用网页替代 API** |
| 网页数据加载不出来（"Failed to load commit list"） | 页面是 JS 渲染的 | 改用别的端点（如 `/commit/<sha>/checks`），或用 `web_fetch` |
| `npx awesome-lint` 报 `Invalid GitHub repo URL: C:\...` | Windows 路径被 `new URL()` 误判成 URL —— **该 linter 的 Windows 缺陷**，Linux CI 正常 |

---

## 10. 速查卡

### 日常

```sh
git checkout develop && git pull
npm --prefix build install
npm --prefix build run bundle      # 改完源码必做
npm --prefix build run check       # 提交前必做
git add -A && git commit -m "feat: xxx"
git push origin develop
```

### 发版

```sh
git checkout release && git merge develop
npm version patch
git commit -am "chore: release v$(node -p "require('./package.json').version")"
git push origin release            # 之后全自动
```

### 本机试用

```sh
dsh plugin --profile <profile> add github:<owner>/<repo>
```

### 验证

```sh
node build/preflight.mjs                     # 发包前
node build/check-market-entry.mjs            # 市场条目
node build/make-index.mjs index.json         # 生成市场索引
curl -sL "https://github.com/<owner>/<repo>/actions/workflows/release.yml/badge.svg" | grep -oE "<title>[^<]*</title>"
```

### 出问题时看日志（不用 API）

```
https://raw.githubusercontent.com/<owner>/<repo>/ci-logs/logs/ci-latest.log
https://raw.githubusercontent.com/<owner>/<repo>/ci-logs/logs/release-latest.log
```

### 永远不要做的事

- ❌ 手改 `main` / `release` 以外的自动分支（`market-index`、`ci-logs`、`ci-logs`）
- ❌ 自己合并 awesome 目录的 PR
- ❌ 手改 `skills/*.md` 里的规范正文（那是用户的原始规范，必须逐字保留）
- ❌ 把 `client.js` 的构建产物从提交里剔除
- ❌ 把 React 打进 bundle（必须 external，与宿主共用 React 实例）
- ❌ 在 `cordis.patch.yml` 里写别名而不是包名
