# dsh-trip-planner

[![ci](https://github.com/ksj1995/dsh-trip-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/ksj1995/dsh-trip-planner/actions/workflows/ci.yml) [![release](https://github.com/ksj1995/dsh-trip-planner/actions/workflows/release.yml/badge.svg)](https://github.com/ksj1995/dsh-trip-planner/releases) [![changelog](https://img.shields.io/badge/changelog-1.0.0-blue)](CHANGELOG.md)


面向 [DeepSeek Harness](https://github.com/DeepSeek-Harness)（DSH）的旅游规划插件。

在左侧栏面板里配置出行参数——时间区间、旅游类型、主要目的、必去景点、想吃的食物，以及可复用的出游人员档案——一键应用到对话，由内置的 `travel-planner` skill 生成逐日结构化旅游计划。

![旅游规划面板](docs/screenshot.png)

---

## 功能

- **出行时间区间**：带时分秒的范围选择器，开始默认 `00:00:00`、结束默认 `23:59:59`；天数由区间自动推算，不重复询问。
- **旅游类型**：`休闲`（悠闲游）或 `特种兵`（早起晚归、多点覆盖），决定整份计划的节奏。
- **主要目的（偏向）**：`景点` / `美食` / `景+吃（均衡）`，决定每天在景点与餐食之间的配比。
- **必去的景点 / 想吃的食物**：自由文本。点名的景点全部排入行程，点名的食物写进具体餐次。
- **出游人员档案**：称呼、关系、出生年月、年龄、活力值、饮食忌口、备注。勾选即作为本次同行人员，人数随之计数；填了出生年月则年龄自动计算，没填则手动填写。
- **应用到对话**：点击后把参数作为一条新消息发送到当前对话，Agent 加载 `travel-planner` skill 生成计划。


## 开发

完整流程（工具链、分支模型、构建、发版与上架）见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

日常开发在 `develop` 分支，`release` 分支负责发布，`main` 保存已发布的代码。

```sh
npm --prefix build install        # 首次
npm --prefix build run bundle     # 改完源码后重建 client.js
npm --prefix build run check      # lint + 测试
```

推送到 `release` 分支会自动打 tag、发布 GitHub Release 并刷新市场索引。
完整说明见 [AGENTS.md](AGENTS.md)，发布流程见 [docs/RELEASING.md](docs/RELEASING.md)。

## 安装

在应用内打开 **插件（Plugins）** → **添加插件（Add plugin）**，安装 `dsh-trip-planner`。

命令行安装：

```sh
dsh plugin --profile <你的 profile> add github:ksj1995/dsh-trip-planner
```

也可以从 [最新版本](https://github.com/ksj1995/dsh-trip-planner/releases/latest) 下载预构建的
`dsh-trip-planner-<版本号>.tgz` 直接安装。

客户端产物已随包提供，安装过程**不需要执行任何构建**。命令行安装后需重启。

## 使用

1. 点击左侧栏的旅游图标。
2. 填写「行程信息」（时间区间、旅游类型、主要目的、必去景点、想吃的食物、预算、出发地、目的地）。
3. 在「出游人员」里创建档案并勾选本次同行者。
4. 点击 **应用到对话并生成计划**。

计划会以结构化行程表出现在对话里：行程概要、每天一张时间线表、六张附表（门票、天气、住宿、行李、活动、费用汇总），以及结尾提醒。

## Skill 做了什么

`travel-planner` 是由本插件 Host 半注册的**真实运行时 skill**（`skills/travel-planner.md`），它把表单与规划过程绑定起来：

- 所有行程必须排在所选时间区间之内；
- 旅游类型决定整体节奏，档案里的活力值只微调个体强度；
- 主要目的决定每天景点与餐食的配比；
- 必去景点不可删除（其余景点可标注为可选）；
- 想吃的食物写进具体餐次，饮食忌口落实到每一餐；
- 每天每个行程块都给出费用预估，文末汇总人均与总费用。

## 技术信息

| | |
|---|---|
| 客户端 UI | [Arco Design React](https://arco.design)（MIT），与宿主 React 共享实例 |
| 运行时 skill | `travel-planner`（见 `skills/travel-planner.md`） |
| 兼容版本 | DSH `>=0.2.0-rc.2` |
| 许可证 | MIT |

Arco 样式表在打包前经过滤：只保留 `.arco-*` 组件规则与设计变量，因此不会影响宿主界面的全局样式。插件跟随宿主的明暗主题。

## 仓库结构

```
index.js                 Host 半 —— 注册 travel-planner skill
client.js                预构建浏览器包（已提交，安装时无需构建）
cordis.patch.yml         bundle 补丁 —— 插入插件行
locale/{en,zh}.json      展示元数据
skills/travel-planner.md 运行时 skill 正文
docs/                    详情文档与截图
build/                   client.js 的源码与测试
```

## 开发

```sh
cd build
npm install
npm run bundle   # 重新构建 arco.bundle.cjs 与 ../client.js
npm run lint     # 对客户端源码做 ESLint no-undef 检查
npm run test     # 单元测试 + 用 jsdom 运行构建产物
npm run check    # lint + 测试 + 样式表安全检查
```

`npm run test` 会在模拟 DSH 客户端模块加载器的 jsdom 环境里运行真实的 `client.js`，因此面板崩溃或标识符未定义会在发布前被发现。

## 许可证

MIT，见 [LICENSE](LICENSE)。第三方声明见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。
