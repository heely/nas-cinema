# 随行影院 · 用 Surge iOS 连接家里的 NAS

如果你平时开着 Surge，可以让它同时访问 Tailscale 私网，保留原来的上网分流。只偶尔使用独立 Tailscale App 的读者可以跳过本篇。

先在 iPhone 上关闭 Wi-Fi，用蜂窝网络和独立 Tailscale App 在 VidHub 播放一段视频。确认能快进后，记下这个可用的媒体源。接入 Surge 后继续用 NAS 的 **Tailscale 地址**、原端口和共享路径。家里的局域网地址不会自动变成远程地址。

## 1. 合并配置

交互登录和自动路由要求 Surge iOS 5.21 或更高版本。私网启用了设备审批时，至少需要 5.22。先备份当前配置和引用的本地文件，再打开[最小配置片段](surge-snippet.txt)。片段不能独立导入。

~~~ini
[Proxy]
Home-Tailscale = tailscale, section-name=home-tailnet

[Tailscale home-tailnet]
interactive-login = true
hostname = surge-iphone
auto-add-magic-dns-rule = true
~~~

- **单文件配置**　把 `Home-Tailscale = …` 这一行加到已有的 `[Proxy]` 里。只保留一个 `[Proxy]`。把完整的 `[Tailscale home-tailnet]` 段放到主配置末尾。
- **拆分配置**　如果主配置的 `[Proxy]` 下只有一行 `#!include Nodes.dconf`，保留这行，在它实际引用的本地文件的 `[Proxy]` 里加策略行。完整的 `[Tailscale home-tailnet]` 段仍放在主配置末尾。只引用 `[Proxy]` 不会自动带入其他段。
- **只读配置**　如果代理来自远程托管或多个文件，编辑入口可能只读。先用可编辑的本地副本，确认能进入策略编辑器再继续。不要把私有配置上传到公开仓库。

如果已有同名策略或同名段，先核对用途，避免重复定义。登录后保持 `section-name` 和段名一致且稳定，改名可能需要重新授权。

## 2. 在 iPhone 上授权一次

1. 断开独立 Tailscale App，保留它的登录状态。iOS 上两款 App 的系统 VPN 不同时开启。
2. 在 Surge 载入修改后的配置。进入「配置」里的代理列表，打开 **Home-Tailscale** 的编辑页，选择交互式登录或网页登录。各版本菜单名称可能略有不同。
3. 打开授权页面，选择 NAS 所在的 Tailscale 网络，确认添加设备。Surge 会注册独立的设备身份。若状态为等待审批，请管理员在 [Machines](https://login.tailscale.com/admin/machines) 核对并批准新设备。
4. 返回 Surge 保存配置，使用「规则判定」模式启动。保持底层代理为默认的 `DIRECT`，关闭仅使用 DERP 的选项。无需设置出口节点、接受入站连接或发布子网路由。

`interactive-login = true` 只引用本机登录状态，粘贴后不会自动弹出登录页。每台设备分别授权，不在片段里填 `auth-key`。不要公开授权链接、账号、设备地址、含凭据的日志或截图。

## 3. 验证播放

保持蜂窝网络，只开 Surge。等待策略运行状态显示 `ready`，再打开原来的 VidHub 远程媒体源，播放并拖动进度条。

自动路由会匹配该私网内**所有可见设备**的 Tailscale 地址和 MagicDNS 域名后缀。无需添加整个地址段的规则。若想限制可访问的设备和端口，请使用 Tailscale 访问策略，并给播放器使用仅能读取影音目录的账号。

| 现象 | 先检查什么 |
| --- | --- |
| 一直在连接 | 确认授权已完成，并检查控制服务器的连接有没有被分流回 Home-Tailscale 自身。避免将它放入通用上网策略组。 |
| 能看到 NAS，打不开目录 | 核对媒体源地址以及新设备的访问权限。SMB 还需核对共享文件夹权限，WebDAV 需核对端口和路径。 |
| 能播放但卡顿 | 看策略运行状态中该 NAS 的实际路径。直连通常更快，持续经 DERP 中继时吞吐量可能受限。再检查家中上行带宽。 |

## 回到独立 App

停止 Surge，打开独立 Tailscale App 并连接原来的私网，继续使用同一个远程媒体源。如要撤销配置，恢复备份的主文件及引用文件。若不再使用 Surge 接入，可在 Machines 中核对并移除对应的 Surge 设备，保留 NAS 和独立 App 的设备记录。

## 官方资料

- [Surge 的 Tailscale 策略、交互登录与运行状态](https://manual.nssurge.com/policies/tailscale.html)
- [Surge 配置格式与分段引用](https://manual.nssurge.com/profile/format.html)
- [Tailscale 与其他 VPN 的兼容性](https://tailscale.com/docs/reference/faq/other-vpns)
- [Tailscale 直连和中继](https://tailscale.com/docs/reference/connection-types)
