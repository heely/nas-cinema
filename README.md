# 随行影院 · NAS Cinema

[English website](https://heely.github.io/nas-cinema/?lang=en) · [Setup guide](GUIDE.en.md) · [Set up with an AI agent](AGENT.en.md) · [Surge for iOS](SURGE.en.md)

Use `?lang=en` or `?lang=zh` to share a page in a specific language, for example [the English setup guide on the site](https://heely.github.io/nas-cinema/?lang=en#guide). Otherwise the site uses your browser language until you choose English or Chinese in the header. It remembers your choice on this device when local storage is available. The English version requires JavaScript.

**一台旧群晖，一间随行影院。** 我在家已经能看片，出门却连不上。后来我关掉 iPhone 的 Wi-Fi，连上 Tailscale，再打开 VidHub，家里那台 DS218+ 的片库就在眼前。

这次改造新增的软硬件支出是 **0 元**。我用的是现有设备和软件，之前的购买费用、宽带及手机流量另算。

[连接动图](https://heely.github.io/nas-cinema/#setup) · [改造手记](https://heely.github.io/nas-cinema/#journal) · [设备清单](https://heely.github.io/nas-cinema/#gear) · [用 Agent 部署](AGENT.md) · [跟着搭建](GUIDE.md) · [算算带宽](https://heely.github.io/nas-cinema/#estimate) · [接入 Surge iOS](SURGE.md) · [反馈问题](https://github.com/heely/nas-cinema/issues)

![随行影院，客厅里的电视和手机播放同一幅湖边落日](cinema.webp)

## 为什么先把影片存到家里

我平时用 OpenList 从夸克网盘里挑出想看的几集，复制到群晖。复制慢一点可以等，看片时再卡就很扫兴。等硬盘里有了完整文件，VidHub 可以直接读共享文件夹。家里不再依赖网盘的实时下载速度，出门后则由 NAS 把视频传给手机。

我的设备有群晖 DS218+、TCL 98Q10K Pro、Mac mini M4、iPhone 和 iPad。型号供参考，电视需支持安装或运行 VidHub。其他支持 SMB 和 Tailscale 的 NAS 也可以参照播放器设置，安装步骤按各厂商说明调整。

| 什么时候 | 怎么走 | 先确认什么 |
| --- | --- | --- |
| 入库 | 夸克网盘 → OpenList 复制 → NAS 硬盘 | File Station 看得到完整视频，已有本地片库可跳过 |
| 在家 | NAS → 局域网 SMB → 电视或 Mac 上的 VidHub | 用只读播放账号，试播并快进 |
| 在外 | NAS → Tailscale 私网 → 手机或平板上的 VidHub | 填 NAS 的 Tailscale 地址，家里要有足够的上传带宽 |
| 离线 | 出门前从 VidHub 下载到设备 | 断网后从下载列表试播，确认手机剩余空间 |

## 有 Agent？从这里开始

打开[一键复制部署指令](https://heely.github.io/nas-cinema/#agent)，把指令粘贴给能连接家里 NAS 的 Agent。先告诉它「我的 NAS 是哪台、想试哪一集、用什么设备看」。例如，家里的电视已经能播，只想给 iPhone 添加远程播放，就让它保留现有片库，先检查 Tailscale 和共享权限。

你负责确认变更、完成登录，并在外部网络试播和快进。没有配置 SSH 也可以按屏幕提示操作。[完整提示词、准备清单和回滚步骤](AGENT.md)里还附了一段只部署本网页的指令。

## 先跑通一集

1. 在群晖建一个影音共享文件夹，如 `Media/TV`。用 OpenList 的「复制」把一集有权保存的影片放进去，核对视频大小。详见[主机、容器、共享目录对照](GUIDE.md)。
2. 在群晖启用 SMB 2/3，用专门的只读账号在 VidHub 添加 SMB 存储。先用局域网地址试播，端口通常为 `445`。
3. 在群晖和 iPhone 上登录同一个 Tailscale 私网。离开家庭 Wi-Fi，在手机上用群晖的 **Tailscale 地址** 添加远程 SMB。保留电视原来的配置。
4. 先试一个文件夹。能播且能拖动进度条，再扩大媒体库范围。担心上行不足，可以先用[带宽估算](https://heely.github.io/nas-cinema/#estimate)算一遍。

**无需公网 IP、端口映射或额外服务器。** 页面只提供教程和本地计算。它不会探测 NAS，也不接收地址、凭据或视频。

## 平时还开着 Surge？

独立 Tailscale App 已能满足外出观看。希望同时保留 Surge 分流时，再看 [Surge iOS 指南](SURGE.md)。[配置片段](surge-snippet.txt)只供合并，使用设备本地的交互式登录。备份原配置，保持底层直连，不用设置出口节点。

## 分享与安全

- 仅处理自己有权保存和播放的内容。项目不提供片源、网盘授权或任何账号。各应用的使用条件和费用以官方为准。
- 不向公网开放 SMB、DSM 或 OpenList。确认只读账号无法改名或删除文件。按需限制私网设备的访问范围。
- 遇到问题可提交 [Issue](https://github.com/heely/nas-cinema/issues)，附设备类型、软件版本、网络类型、直连或中继状态以及脱敏现象。不要上传完整配置、私人地址、授权链接、Cookie、令牌或账号截图。

## 请我喝一杯咖啡

如果你已经能在路上接着看家里的电影了，欢迎[请我喝一杯](https://heely.github.io/nas-cinema/#coffee)。瑞幸中杯 9.9 元、瑞幸大杯 13.9 元、霸王茶姬 19.9 元。教程免费，也欢迎直接把它分享给朋友。

## 本地使用与维护

下载仓库后直接打开 `index.html` 即可使用。也可以在项目目录运行 `python3 -m http.server 8080 --bind 127.0.0.1`，访问 `http://127.0.0.1:8080/`。页面没有构建依赖，不加载外部字体、脚本或统计服务。用 Node.js 20 或更高版本运行 `node --test checks.test.cjs`，检查带宽计算、链接、页面控件和配置示例。

部署到已有静态站点时只需将 `index.html`、`style.css`、`app.js`、`mark.svg`、`cinema.webp` 放在同一个独立目录。自建站点可自行更新分享预览图的绝对地址。网站和家庭播放网络相互独立。

可选的 `pay/` 是静态收款提示页，默认关闭。它仅在本机识别微信或支付宝浏览器，不创建订单、不确认到账。仓库不含任何收款码。部署副本时请保留关闭状态，除非已准备好可公开且适用于当前场景的收款入口。

本项目是个人使用经验整理，与各软件厂商没有隶属关系。封面为 AI 生成的客厅示意图。
