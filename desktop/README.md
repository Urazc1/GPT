# 下次吧 · 模拟电脑

默认开发入口是 2022 年的 B2 第一幕。2013 年的旧盘单独构建，原有存档和回归用例继续使用。两版共用 Windows 7 外壳、开关机、IE、文件管理、记事本和照片查看器。请使用 Node.js 22.23 或更新版本，在 desktop 目录运行。

| 用途 | 命令 | 产物或行为 |
| --- | --- | --- |
| 安装锁定的依赖 | `npm.cmd ci` | 首次启动或依赖更新后运行 |
| B2 本地开发 | `npm.cmd run dev -- --host 127.0.0.1 --port 5175 --strictPort` | 离线合成身份 |
| 旧版开发 | `npm.cmd run dev:legacy` | 2013 年封闭试玩 |
| 构建两套离线版 | `npm.cmd run build` | `dist-b2/试玩版.html` 与 `dist/试玩版.html`，各自可双击打开 |
| 只构建 B2 | `npm.cmd run build:b2` | 内联所选内容和资源，运行时无需请求 JSON |
| 联网开发 | `npm.cmd run dev:online -- --host 127.0.0.1 --port 5175` | 需要进度服务，端口 3100 |
| 联网构建 | `npm.cmd run build:online` | 生成 `dist-online/`，需同源提供进度接口 |

## B2 短试玩

第一次开机后，填写虚构用户名进入“调查清单”。桌面上可以重新打开它。四期可按任何顺序查阅，材料均为试写，插图与听写稿替代尚未定稿的照片和录音。离线模式按四期中任意三期各打开一份对应的本地材料或关联网页来开放报告。输入四项非空作答后固定演示 NE，完成度为测试值，不判题。返回桌面后可继续核查和提交。BE 等结果通过测试响应验收。

- 编辑 [content/manifest.json](content/manifest.json) 中的 `story` 可改开场和四期入口。目录采用固定 ID 加父 ID。把 `trees/issue04.json` 中的 `case.room.parent` 改为 `desk`，整组资料就会出现在桌面。改名时保留 ID。
- 网页、频道和段落在 `sites/` 中维护。添加站点后在 `sources.sites` 登记，推荐链接可在 `shell.navigation` 添加。按钮引用 `actions/` 的动作，支持 `openFile`、`openPage`、`saveText`、`offlineLink`。页面内容和下载均按纯文本显示。
- 两条入口共用 `endpoints["bbs.room"]`。当前使用保留域名占位，模拟 IE 不打开真实外站。改地址或附件后应递增 `contentVersion`，旧下载保留原文。同版本重复下载打开已有副本。修改后先运行 `npm.cmd run content:check`，再重新构建。构建按清单显式读取，不扫描目录。只把公开材料放在清单中。
- 展示存档键为 `xch:desktop:v2:<instanceId>:<worldId>:<playerId>`，离线身份由 `xch:story:demo` 保留。旧版只使用 `xch:desktop:v1`。切换浏览器、文件路径或协议可能改变存储空间。存储不可用时任务栏提示“仅本次会话”。Ghost 重置会清除本地笔记等展示状态，不能撤销服务端事实。
- 联网协议按 [技术架构](../docs/05_技术架构.md) 适配，服务端决定身份、`canSubmit`、设备和主题。开发代理仅开放 players、state、observations、submissions 和 devices/usb.xu。实现暂约定 state 未建档返回 204 或 401，建档和观察返回完整快照，提交返回 `{result, completion?}`。收到 `usb.xu` 授权后，单独请求 `GET /api/story/v1/devices/usb.xu`，响应需含 instanceId、worldId、playerId、revision、contentVersion 及 entries。设备子项 ID 以 `usb.xu.` 开头，父 ID 指向 `usb.xu` 或设备目录。只读文本、目录和锁定提示由服务下发。未授权内容、答案与正式判分不在离线包内。真实接口、解锁、永久结局和收尾演出仍待联调。

## 联调入口

后端可直接导入 [OpenAPI 3.1 接口文件](api/story.openapi.json)。前端和 Vite 代理共用 [接口清单](src/story/routes.ts)。联网开发默认将请求转给 `http://127.0.0.1:3100`。使用其他端口时，可在 PowerShell 中设置开发代理目标。

```powershell
$env:STORY_API_TARGET = "http://127.0.0.1:4100"
npm.cmd run dev:online -- --host 127.0.0.1 --port 5175 --strictPort
```

生产环境由网站反向代理以下同源路径。副本会话由服务端设置和校验，切号时重新读取快照。日志授权、账号关联和剧情后台事件由对应服务端处理，桌面不接收外部脚本直接授予设备或结局。

| 方法与路径 | 联调约定 |
| --- | --- |
| `POST /api/story/v1/players` | 提交显示名和 requestId，超时重试复用原号 |
| `GET /api/story/v1/state` | 可选 ETag 和 If-None-Match。先验证会话，ETag 应区分副本、玩家、世界、内容版本和修订号，未变化时可返回 304 |
| `POST /api/story/v1/observations` | 按 operationId 去重，校验 contentKey、read 动作与内容版本 |
| `POST /api/story/v1/submissions` | 按 submissionId 去重，提交四项原文和内容版本，待核验时返回 pending |
| `GET /api/story/v1/devices/usb.xu` | 每次读取都复核权限。锁定条目仅返回元数据，未授权时返回 403 |

运行 `npm.cmd run test:api` 会临时启动本地 HTTP 测试服务及开发代理，按接口文件校验请求和响应。测试完成后自动关闭，不依赖其他项目。

## 检查 B2

```powershell
npm.cmd run content:check
npm.cmd run typecheck
npm.cmd test
npm.cmd run test:content
npm.cmd run build
npm.cmd run test:b2
npm.cmd run test:api
npm.cmd run test:online
```

`test:b2` 使用两个离线构建核对内容隔离，并分别测试快照与附件。 `test:online` 使用 Playwright 拦截请求提供固定响应，不访问其他项目。以下旧盘说明和原有浏览器回归命令只针对 legacy。

---

## Legacy · 许航的旧电脑

这是 2013 年旧盘的**封闭试玩版**。剧情和账号为联调用例。不要向真实平台搜索这些署名，不要部署到公网。所有内容都在本地模拟。无需真实账号、数据库或其他项目。待定内容见 [清单](待定清单.md)。

## 开机素材

本版保留 [Windows 7 启动序列 BMP](materials/activity.bmp)，构建时转为无损图集。首次启动和重启均播放全部 105 帧。已经打开过试玩版时，通过「开始 → 关机旁的箭头 → 重新启动」查看完整动画，刷新网页仍按约定直接进入欢迎页。素材来源、版本核实情况及仍需替换的部分见[素材来源](素材来源.md)。

## 启动

Windows 下可以直接双击 `dist/试玩版.html`。单文件存档取决于浏览器对 file URL 的支持。若要持续保留进度，建议用同一浏览器和固定地址访问开发服务。网页与双击文件使用不同的存档空间。

使用 Node 22.23 或更高，在 desktop 目录执行：

```powershell
npm.cmd ci
npm.cmd run dev:legacy -- --host 127.0.0.1 --port 5175 --strictPort
```

打开 http://127.0.0.1:5175/ 。首次访问自动进入 5 秒的 Ghost 演示。Windows 启动动画结束后会黑屏 1 秒，随即显示欢迎页。再次访问时直接显示欢迎页，默认关闭上次的窗口。欢迎页用约 0.38 秒淡出至全黑，短暂停留后，桌面用约 0.46 秒淡入。模拟关机后可以按机箱电源重新启动。

进入系统后双击图标，触摸屏单击，键盘可 Tab、Enter、Esc。任务栏用于切换或最小化窗口。点击桌面右下角“关于与退出”查看说明。桌面、任务栏和开始菜单使用 Internet Explorer，默认打开旧版 hao123。可在百度输入框检索本地网页、切换搜索频道，或点分类行右侧的“更多”展开网址。没有保存快照的站点会显示 IE 脱机提示。

**重看启动效果**　在桌面右下角打开“关于与退出”，点击“重播 Ghost 和开机过程（保留存档）”。演示从 5 秒的 Ghost 还原画面开始，经过 BIOS 自检、约 1.35 秒的黑屏闪烁光标、约 8.75 秒的 Windows 动画和欢迎页，返回原来的窗口。也可在开始菜单关机旁的箭头中选择“重新启动”，直接从自检开始。

- 玩家笔记可通过桌面右键新建。编辑已命名的笔记时自动保存。空白记事本先按保存，文档默认出现在“我的文档”。
- 桌面右键进入个性化或文件夹选项，可切换基本模式、恢复小工具及显示隐藏项目。手机使用单窗布局，部分右键操作可从开始菜单或资源管理器工具栏进入。
- 存档键为 `xch:desktop:v1`。仅保留游戏状态，不上传笔记和搜索。若要清除，请从开始菜单关机按钮旁的箭头重启，自检时点击 F12，选 Ghost Recovery，两次确认。此操作会删除该浏览器此来源的游戏存档。
- 浏览器内置地址仅指向模拟页面。页面不访问第三方，也不接入真实系统、进程或文件。声音素材尚未装入。

## 千千静听和 QQ

- 千千静听使用 5.7.9 的 TT.experience 皮肤。拖动标题可移动整组面板。点击「列表」「均衡器」「歌词」切换相应面板，右上角可切换迷你模式。调节音量、均衡器或预设只改变模拟界面。原有录音仍然缺失，未接入音频或联网下载。列表菜单中的「默认列表」可恢复本次关闭的条目。
- QQ 登录页使用 2013 版布局。只能用故事预设帐号，页面没有可输入帐号或密码的文本框。点击「登录」后等待连接失败，再点击「进入离线模式」查看本地消息。右上角设置可切换蓝天和山景。登录偏好只保存在本游戏的本地存档中。

## 窗口动效

Windows 7 Aero 主题下，窗口和系统对话框开关时会以底边为轴淡入、淡出。最小化和恢复时会缩放到对应的任务栏按钮或从按钮展开。可在桌面右键「个性化」选择 Windows 7 基本来停用动效，浏览器报告减少动态效果偏好时也会直接切换。

## 开发与验证

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run test:boot
npm.cmd run test:ra2
npm.cmd run test:skins
npm.cmd run test:aero
npm.cmd run test:e2e
npm.cmd run test:extra
```

构建会生成相对路径的静态站点与单文件 HTML。test:e2e 默认打开构建后的离线试玩版，可通过 DESKTOP_URL 改为开发服务。test:extra 依赖构建，使用隔离的临时浏览器会话测试离线文件与 /try/ 子路径。测试优先使用本机 Chrome 或 Edge，也可以使用 Playwright 已安装的 Chromium。

- src/content.ts 集中保存文件样例与页面索引，src/Hao123.vue 和 src/hao123.ts 分别负责起始页布局与导航数据，src/LegacyWeb.vue 包含旧版快照和当前页面，src/LegacyOutside.vue 包含站外测试工具。旧盘组件只在旧版选择。
- src/Viewer.vue 支持滚轮缩放、拖动、幻灯片和并排对照。对照范围包括当前相册与已看过的照片。src/Photo.vue 为同一幅电车示意图提供裁切、水印、相似帧与原片。更换为授权照片时同步调整说明及文件属性。
- src/QQ.vue 使用生成的联系人与 src/messages.ts 内的示例对话。消息管理器支持跨联系人、跨群及按日期检索。群资料、播放器、BIOS 及部分软件是局部模拟。没有完整多年聊天、真实音轨、真实论坛连接、完整的搜索引擎或操作系统。
- 「计算机 → 游戏 (E:) → Ra2」可浏览和搜索 9 个子文件夹及 367 个文件名。此目录只保存相对路径与程序图标，修改日期沿用剧情日期。双击其中的文件会提示无法访问。试玩版无需安装游戏。
- 资料只读。压缩包是剧情道具。未实现的程序会显示模拟错误。重置仅对本游戏生效。

<details><summary>内部验收路径（含试玩谜底）</summary>

1. 长春都市传说 → 选题表 → 第四期 → 走访、未核实。浏览器搜索“等我一下”，对照转载中的错字、宽街一楼失效图和当前版本。恢复图片只有临时文字说明，最终附件仍待确定。
2. 计算机搜索“航拍 不是航拍”，读导出说明。比较我的照片下的已发与底片。也可反向先看照片。
3. 右下角模拟站外搜索“候车室·样例07”，对比相似账号和黄票、弯月划痕，看到异常动态。回电脑搜索“黄票”，重读周末聊天。未设置任务清单、强制通关弹窗或自动提示。
4. 非必需探索包括 QQ 离线登录、旧标题还原、开启隐藏文件、读取照片属性，再用拍摄日期解压冲印备份。

</details>
