# 《下次吧》　长春音乐 ARG

**内部策划与开发，含完整剧透。B2 为当前主方案，策划基线 v1.0，2026-12-27。**

从 [项目总览](docs/00_项目总览.md) 开始。继续讨论请看 [策划进度](策划进度.md) 和 [新对话接续](新对话接续.md)。[B2 原始问答](B2线人物关系暂定稿.md) 已到第 129 题，下一题讨论许航摄影账号的发现途径。

| 项目 | 可开始的开发 | 对照现有实现 |
| --- | --- | --- |
| 模拟电脑 | [开发文档](docs/desktop_模拟电脑开发.md) · [JSON 模块化优化](docs/desktop_JSON模块化优化.md) · [样本清单](docs/examples/desktop/manifest.json) | [封闭试玩](desktop/README.md) |
| 宽街社区 | [开发文档](docs/bbs_宽街社区开发.md) | [会员与论坛](bbs/README.md) |
| 星笺空间 | [开发文档](docs/space_星笺空间开发.md) | [空间与内容管理](space/README.md) |

## 策划与联调

- [核心设定](docs/01_核心设定.md) · [故事时间线](docs/02_故事时间线.md) · [玩家流程与结局](docs/03_玩家流程.md) · [四期传闻设计](docs/09_四期传闻设计.md) · [证据关系表](docs/04_证据关系表.md)
- [三项目技术架构](docs/05_技术架构.md) · [内容制作清单](docs/06_内容制作清单.md) · [待决事项](docs/07_待决事项.md) · [变更记录](docs/08_变更记录.md)

优先做一段可独立验证的试玩。玩家在自己的模拟电脑上查四期传闻，能停在 NE，也能把失效地址带进真实浏览器。文档里的新增接口、JSON 内容包及测试用例是下一阶段的开发方案。当前桌面仍是 2013 年旧盘原型。

<details><summary>历史稿与讨论记录</summary>

[A 线故事第二稿](故事草稿.md) · [第一稿](旧稿/故事初稿.md) · [旧人物档案](人物设定档案.md) · [第一阶段旧谜题](第一阶段谜题设计.md) · [原型开发文档](第一层模拟电脑开发文档.md) · [朋友讨论纪要](讨论材料/下次吧-故事线B讨论纪要.md)（[PDF](讨论材料/下次吧-故事线B讨论纪要.pdf)）

</details>

## 当前原型

[模拟电脑](desktop/README.md)可独立离线试玩。另有两个项目各自提供前端和 API，可独立运行。

- [bbs](bbs/README.md) 包含论坛、会员和管理验证，原有配置已移到 bbs/.env。
- [space](space/README.md) 包含个人空间、装扮、访问权限和内容管理。空间使用本地虚拟角色数据，不需要访客注册。
- bbs/.data 和 space/.data 均为私有数据目录。备份时请包含这两个目录、bbs/.env 和远程帖子库。不要把整个工作区当作静态网站发布。

## 本机运行

使用 Node.js 22.23 或更高版本。在两个 PowerShell 窗口中分别从工作区根目录启动。已有依赖和构建结果时可直接进入相应目录执行 `npm.cmd start`。

```powershell
Set-Location bbs
npm.cmd ci
npm.cmd run build
npm.cmd start
```

```powershell
Set-Location space
npm.cmd ci
npm.cmd run build
npm.cmd start
```

打开 [宽街社区](http://127.0.0.1:3100/) 或 [个人空间](http://127.0.0.1:3200/space/#lin)。管理入口是 /#admin 和 /space/#admin。两个项目分别使用各自目录中的管理密钥。

开发时保持对应后端运行，在项目目录另开终端执行 `npm.cmd run dev`。论坛开发地址为 http://localhost:5173/ ，空间开发地址为 http://localhost:5174/space/ 。修改后端后重启对应服务。
