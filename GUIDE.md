# 把夸克里的影片存到群晖，用 VidHub 在家和外出时播放

这套方法用群晖 DS218+（DSM 7.2.2）保存视频。OpenList 负责把夸克里的文件复制到硬盘，VidHub 通过 SMB 读取本地片库。在家用 TCL 98Q10K Pro 和 Mac mini M4 播放，外出用 iPhone 或 iPad 连接 Tailscale，继续读同一份文件。**复制完成后，播放就不再依赖夸克或 OpenList。**

以下假设 OpenList 已在 NAS 上运行。先用一集有权保存的影片走完流程，再复制整季。已有本地片库的读者可从第 3 步开始。目录均为示例，尖括号里的内容请换成自己的值，填写时去掉尖括号。

## 1. 确认 OpenList 写到了哪块硬盘

在 DSM「控制面板 → 共享文件夹」新建或选用 `Media`，用 File Station 在里面建 `Movies` 和 `TV`。确认可用空间足够。若使用 Container Manager，检查 OpenList 容器的卷映射。同一集视频在各处会显示不同的路径。

| 在哪里看 | 示例路径 | 用途 |
| --- | --- | --- |
| 群晖主机 | `/volume1/Media/TV` | 硬盘上的实际目录 |
| OpenList 容器 | `/media/TV` | 把主机的 `/volume1/Media` 读写映射到 `/media` |
| OpenList 网页 | `/本地/TV` | 复制时选这个目标 |
| VidHub 的 SMB 共享 | `Media/TV` | 播放时勾选这个文件夹 |

进 OpenList「管理 → 存储 → 添加」，选[本机存储](https://doc.oplist.org/guide/drivers/local)，挂载路径填 `/本地`，根文件夹填 `/media`。直接在群晖上运行的非容器版本，根文件夹填 `/volume1/Media`。保存后打开 `/本地`，应该能看到刚建的两个文件夹。

找不到文件夹时先核对[目录映射](https://docs.docker.com/engine/storage/bind-mounts/)。能看到却写不进去，再查[容器运行用户的权限](https://doc.oplist.org/guide/installation/docker)。只给需要写入的目录授权，保留原有配置卷。

**先验证路径。** 在 OpenList 的 `/本地/TV` 下新建一个空目录，刷新 File Station 的 `Media/TV`。两边都能看到同一目录再继续。如果文件只写进了容器内部，群晖的共享文件夹里看不到它，重建容器时还可能丢失。

## 2. 从夸克复制一集，确认已经落盘

1. 若尚未挂载，在 OpenList「管理 → 存储 → 添加」里选择对应的[夸克驱动](https://doc.oplist.org/guide/drivers/quark)，按该驱动说明授权。普通夸克网盘可将挂载路径设为 `/夸克`，根文件夹 ID 填 `0`。已有挂载可直接用。请勿公开 Cookie、令牌或登录二维码。
2. 回到文件列表，进入 `/夸克`，勾选一集视频和对应字幕，点 **复制**，选择 `/本地/TV` 并确认。保留网盘原件。点「下载」通常会把文件保存到打开浏览器的设备上。
3. 到「管理 → 任务 → 复制」检查结果。[跨存储复制](https://github.com/OpenListTeam/OpenList/blob/4df9d8dbb9023b534bb9a8763a6da35a6e0e03a9/internal/fs/copy_move.go#L177-L357)会逐项传输，整季目录还会生成子任务。等所有文件成功，再打开群晖 File Station 的 `Media/TV` 核对文件名、数量和大小。只有几 KB 的 `.strm` 通常只是播放链接。

整季复制时选目标父目录，OpenList 会保留所选的季目录。例如勾选 `第一季`，目标选 `/本地/TV/剧名`，最终目录就是 `Media/TV/剧名/第一季`。补集时进入源目录，只选缺的几集复制到本地对应的季目录，避免跳过同名文件夹后漏集。

## 3. 在家用 VidHub 读取群晖共享

在 DSM「控制面板 → 文件服务 → SMB」[启用 SMB](https://kb.synology.cn/zh-cn/DSM/help/SMBService/smbservice_smb_settings)，建议最低 SMB 2、最高 SMB 3。在「用户与群组」建立普通播放账号，再到「共享文件夹 → Media → 编辑 → 权限」给它[只读权限](https://kb.synology.cn/zh-cn/DSM/help/DSM/AdminCenter/file_share_privilege)。这样能避免播放器误删原片。OpenList 的写入权限另行管理。

在 VidHub 打开「文件源 → ⋯ → 添加/修改文件源 → 添加存储 → 网络共享 → SMB」。首次使用也可从媒体库的「添加」进入。电视端菜单名称可能略有不同，参见 [VidHub 文件源说明](https://zh.vidhub.okaapps.com/file-sources/)。

| 设置项 | 在家 | 外出 |
| --- | --- | --- |
| 服务器地址 | `<NAS 局域网地址>` | `<NAS 的 Tailscale 地址>` |
| 端口 | `445` | `445` |
| 用户名、密码 | 群晖播放账号及密码 | 同一只读账号 |
| 路径 | 可先留空 | 可先留空 |

连接后进入 `Media`，勾选 `TV` 或 `Movies`，命名并完成。**只选需要的子目录**，避免把父目录和子目录重复导入。直接从 SMB 文件源打开刚复制的一集，拖到中段、片尾各试一次，检查声音和字幕。

如果媒体库里还有同名的网盘版本，第一次试播请从「文件源」进入刚添加的 SMB 目录。也可以在 Mac 的访达中按 `⌘K`，输入 `smb://<NAS 局域网地址>/Media`，用相同的只读账号检查文件。这样能把共享权限问题和 VidHub 的影片匹配问题分开。

按[命名规范](https://zh.vidhub.okaapps.com/vidhub-file-naming-convention/)给文件起名，例如 `片名.年份.mkv`、`剧名.S01E01.mkv`。新增影片后，移动端长按、Mac 右击对应文件夹，选[重新扫描](https://zh.vidhub.okaapps.com/use-file-source/)。

## 4. 外出用独立 Tailscale App 连接

1. **群晖端**。已安装并在线可直接继续。新装按 [Tailscale 群晖指南](https://tailscale.com/docs/integrations/synology)，从[稳定版下载页](https://pkgs.tailscale.com/stable/#spks)选择对应型号和 DSM 版本的 SPK。DS218+ 选 DSM 7 的 x86_64 包，在「套件中心 → 手动安装」完成安装，打开并登录。
2. **手机或平板端**。安装 [Tailscale](https://tailscale.com/docs/install/ios)，允许添加 VPN 配置，登录同一个私人网络。连接后，在设备列表里复制 **NAS** 的 Tailscale 地址。仅访问这台群晖，无需启用出口节点、子网路由，也无需将 SMB、DSM 或 OpenList 端口映射到公网。
3. **模拟外出**。iPhone 关闭 Wi-Fi，改用蜂窝网络。打开[「文件」App](https://tailscale.com/docs/use-cases/personal-or-at-home-use/access-nas-media-file-servers?tab=ios+%2F+ipados) 的「浏览 → ⋯ → 连接服务器」，填 `smb://<NAS 的 Tailscale 地址>`，以注册用户身份输入群晖播放账号。看到 `Media/TV` 后，再按上表在 VidHub 添加外出用的 SMB 存储，先试一个小目录。

保留家中电视和 Mac mini 的原配置。日常外出时，先确认 Tailscale 已连接，再选外出的 SMB 文件源。只有 Wi-Fi 的 iPad 可以连接手机热点测试。若还要使用 Surge，可看[进阶配置](SURGE.md)。

## 5. 外出播放需要多少上行

按十进制 GB 估算，**平均码率（Mbps）≈ 文件大小（GB）× 8000 ÷ 时长（秒）**。一集 45 分钟、大小 4.5 GB，平均约 13.3 Mbps。按平均值的 1.5 倍预留，家里可用上行和外出端可用下行都建议达到约 20 Mbps。这个余量是经验值，码率峰值、拖动进度和多人同时播放还需另算。

在家播放只经过局域网。外出时，NAS 会从家里上传原文件，VidHub 在播放设备上解码。用蜂窝网络从头看完上面的例子，流量大致相当于文件大小，另有传输开销。流量有限时先选体积较小的版本。

## 6. 按现象排查

| 遇到的问题 | 优先检查 |
| --- | --- |
| 复制失败 | 试读夸克源文件，核对 OpenList 复制权限、目标目录写权限和剩余空间。 |
| 在家能播，外面连不上 | 检查两端是否在线、地址是否属于 NAS，再查 Tailscale 访问规则和 DSM 防火墙是否允许该设备访问 TCP 445。 |
| 「文件」能读，VidHub 不能 | 核对协议为 SMB、路径留空、使用群晖账号。不要填 WebDAV 的 `/dav/`。 |
| 能播放但经常卡顿 | 用同一网络试低码率文件，再对比手机流量。若持续经过 [DERP 中继](https://tailscale.com/docs/reference/connection-types)，实际吞吐可能低于家庭宽带测速结果。 |
