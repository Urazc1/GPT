# 长春音乐 ARG

**新对话请先看[策划总览](策划进度.md)和[新对话接续](新对话接续.md)。** 当前讨论 B 线第二幕，详见[朋友讨论纪要](讨论材料/下次吧-故事线B讨论纪要.md)（[PDF](讨论材料/下次吧-故事线B讨论纪要.pdf)）。

A 线故事见[《下次吧》第二稿](故事草稿.md)（内部阅读，含结局）。[第一稿](旧稿/故事初稿.md)已归档。

模拟电脑已进入谜题设计阶段。接入调查笔记请先看[第一阶段谜题设计](第一阶段谜题设计.md)。原型参考见[开发文档](第一层模拟电脑开发文档.md)，剧情进度见[策划总览](策划进度.md)。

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
