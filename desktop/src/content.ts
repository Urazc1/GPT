import type { Entry } from "./core.ts";
import { directories, filenames } from "./ra2.ts";
export const files: Entry[] = [];
function add(
  id: string,
  name: string,
  parent: string,
  kind = "folder",
  body = "",
  date = "2013-08-17",
  alias = "",
  hidden = false,
) {
  files.push({ id, name, parent, kind, body, date, alias, hidden });
}
add("pc", "计算机", "", "pc");
for (const [i, name] of [
  "本地磁盘 (C:)",
  "软件 (D:)",
  "游戏 (E:)",
  "资料 (F:)",
].entries())
  add("CDEF"[i]!, name, "pc", "drive", ["100", "200", "300", "331"][i]!);
for (const [id, name, p] of [
  ["users", "用户", "C"],
  ["user", "许航", "users"],
  ["docs", "我的文档", "user"],
  ["desk", "桌面", "user"],
  ["old", "旧资料", "F"],
  ["chat", "聊天导出", "old"],
  ["photos", "我的照片", "F"],
  ["sent", "已发", "photos"],
  ["raw", "底片", "photos"],
  ["cases", "长春都市传说", "F"],
  ["other", "其他线索", "cases"],
  ["songs", "我的音乐", "user"],
  ["dl", "下载", "user"],
])
  add(id!, name!, p!);
for (const [p, list] of Object.entries({
  C: ["Windows", "Program Files", "Program Files (x86)"],
  D: ["Tencent", "Adobe", "WinRAR", "TTPlayer"],
  E: ["Steam", "Warcraft III", "Minecraft"],
  F: ["学校", "相机备份"],
})) {
  for (const name of list) {
    add(name, name, p, p === "C" ? "locked" : "folder");
    if (p !== "C") add(name + "1", name + ".dat", name, "broken");
  }
}
add("Ra2", "Ra2", "E");
for (const paths of [directories, filenames]) {
  for (const id of paths) {
    const split = id.lastIndexOf("/");
    const name = id.slice(split + 1);
    const kind =
      paths === directories ? "folder" : /\.exe$/i.test(name) ? "exe" : "file";
    add(id, name, id.slice(0, split), kind);
  }
}
add(
  "index",
  "选题表.txt",
  "cases",
  "text",
  `长春都市传说    今年暑假整理

01   人民大街地下的秘密通道    已发
02   脚下的河流                已发
03   54 路末班电车             已发
04   放学后别回头              缺原帖附件

备选
05   南湖不结冰的地方
06   文化广场的影子
07   消失的站牌

正文发宽街，照片和花絮放空间。
第四期的几个说法先放在一起。`,
  "2013-08-21",
);
[
  "人民大街地下的秘密通道",
  "脚下的河流",
  "54 路末班电车",
  "放学后别回头",
].forEach((t, i) => {
  const id = "issue" + i;
  add(id, "第" + "一二三四"[i] + "期", "cases");
  if (i < 3)
    add(
      "post" + i,
      "正文.txt",
      id,
      "text",
      t +
        "\n\n" +
        [
          "从人民广场一路通到车站？问了三个人，三个人说的入口都不一样。附近确实有人防工程，可谁也没走完全程。",
          "晴天也能听见水声。我在旧地图上找到了头道沟，桥怎么还在，河却不见了？后来才知道那段河改成了暗渠。",
          "一辆电车过站不停，里面没有乘客。天亮去看，发现挡风玻璃下面有块回库的牌子。",
        ][i] +
        "\n\n宽街社区 · 航拍不是航拍",
      "2013-07-2" + i,
    );
});
add(
  "walk",
  "走访.txt",
  "issue3",
  "text",
  "8 月 18 号   放学后别回头\n\n有人说不能回头，也有人记得，后面的小孩喊的是“等我一下”。\n问是哪所学校，谁都说是隔壁学校。\n\n搜老帖试试，关键词别带校名。",
  "2013-08-18",
  "放学别回头",
);
add(
  "stop",
  "未核实.txt",
  "issue3",
  "text",
  "三个地方都写成“第二根电线竿”。连错字都一样，可能就一个人写的。\n\n找到宽街最早那篇了，一楼的图打不开。给楼主发过站内信，没回。\n没有原图，先放着。",
  "2013-08-23",
);
add(
  "draft",
  "草稿.txt",
  "issue3",
  "text",
  "第四期 / 放学以后\n\n你有没有听过这样的说法？走到第二根电线杆的时候，如果身后有人喊你，千万别回头。\n\n（下面等楼主回了再写）",
);
add(
  "options",
  "备选.txt",
  "other",
  "text",
  "南湖冰面 / 文化广场的影子 / 站牌是不是改名了？",
);
add(
  "alias",
  "导出说明.txt",
  "photos",
  "text",
  "宽街还叫航拍不是航拍。\n发图统一用右下角那版签名，别再压两遍。\n原片在底片，发过的照片放已发。",
  "2013-07-17",
);
const desc = "车窗左下角夹着半张黄色车票，玻璃上有一道弯月形划痕。";
add(
  "print",
  "湖西路.jpg",
  "sent",
  "photo",
  desc + "右下角署名「候车室·样例07」。",
  "2013-07-17",
  "黄票",
);
add(
  "raw1",
  "DSC_0716.jpg",
  "raw",
  "photo",
  desc + "右边露出站牌。",
  "2013-07-16",
  "黄票",
);
add(
  "near",
  "DSC_0717.jpg",
  "raw",
  "photo",
  "同一路口的另一辆电车，玻璃没有划痕。",
  "2013-07-16",
);
export const chat =
  "周六  22:14\n小卷　你那张拍歪了。\n阿航　哪张？\n\n周日  09:03\n小卷　夹着黄票那张啊。\n阿航　那是你站歪了吧\n小卷　中午出去吃？\n阿航　行啊，等我把卷子交了。";
add("friend", "周末.txt", "chat", "text", chat, "2013-07-21", "黄色车票");
add(
  "list",
  "开学要带.txt",
  "docs",
  "text",
  "两张一寸照片\n物理卷子\n借的读卡器",
);
add(
  "backup",
  "冲印备份.rar",
  "old",
  "zip",
  "密码提示：湖西路原片的拍摄日期，八位数字。",
);
add(
  "memo",
  "冲印清单.txt",
  "photos",
  "text",
  "湖西路洗两份，给小卷留一张。",
  "2013-07-22",
  "",
  true,
);
add("bad", "未命名.bmp", "dl", "broken");
add(
  "discard",
  "第四期_旧标题.txt",
  "issue3",
  "text",
  "别等他了\n\n算了。还不知道原话是什么，标题先别起了。",
);
add("dup", "重复下载.tmp", "dl", "broken");
export const bin = ["discard", "dup"];
for (const [id, n, k] of [
  ["web", "Internet Explorer", "web"],
  ["qq", "腾讯 QQ", "qq"],
  ["music", "千千静听", "music"],
  ["player", "Windows Media Player", "music"],
  ["notepad", "记事本", "text"],
  ["time", "日期和时间", "time"],
  ["bin", "回收站", "bin"],
  ["sound", "音量", "sound"],
  ["prefs", "文件夹选项", "prefs"],
  ["theme", "个性化", "theme"],
  ["system", "系统", "system"],
  ["manager", "任务管理器", "blocked"],
  ["game", "Warcraft III", "broken"],
  ["ps", "Adobe Photoshop", "broken"],
  ["about", "关于与退出", "about"],
])
  add(id!, n!, "", k);
export const desktop = [
  "pc",
  "user",
  "bin",
  "web",
  "qq",
  "music",
  "ps",
  "game",
  "cases",
  "photos",
  "docs",
  "notepad",
];

export const pages = [
  [
    "cache",
    "宽街社区 · 放学路上听来的事",
    "等我一下 放学后别回头 放学别回头 第二根电线竿 航拍不是航拍",
    "2011-11-06",
  ],
  [
    "a",
    "北风的日志 · 放学别回头",
    "站在第二根电线竿下面，有人会喊“等我一下”。转自宽街。",
    "2012-03-09",
  ],
  [
    "b",
    "校园逸闻 · 我们学校也有",
    "过了第二根电线竿，身后传来一声“等我一下”。",
    "2012-11-23",
  ],
  [
    "c",
    "街头故事汇 · 放学以后",
    "第二根电线竿，身后的小孩。原作者不详。",
    "2013-02-08",
  ],
  [
    "photo",
    "宽街社区 · 54 路电车随拍",
    "航拍不是航拍 的摄影帖。湖西路，傍晚六点。",
    "2013-07-18",
  ],
  [
    "space",
    "星笺空间 · 阿航的候车室",
    "冲了两张片子，颜色还是有点偏。小卷说那张都没拍正。",
    "2013-07-24",
  ],
  [
    "news",
    "长春晚报 · 城市服务",
    "长春周末天气晴好，适合户外活动。",
    "2013-08-23",
  ],
  [
    "games",
    "游戏攻略 · 局域网联机",
    "魔兽争霸 版本不一致时看不见房间。",
    "2013-06-01",
  ],
  [
    "map",
    "长春公交查询",
    "54 路有轨电车 / 湖西路，照片拍摄地点。",
    "2013-04-02",
  ],
  ["soft", "下载中心 · 千千静听", "音乐播放器安装包已下架。", "2012-09-12"],
  ["lost", "长春怪谈投稿站", "旧站已停止服务。没有保存正文。", "2013-03-11"],
] as string[][];
