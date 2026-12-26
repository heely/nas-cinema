# NAS Cinema · Watch your Synology library at home and on the go

I store my videos on a Synology DS218+ running DSM 7.2.2. I use OpenList to copy files from Quark Drive to the NAS, then play them in VidHub over SMB. At home I watch on a TCL 98Q10K Pro or an M4 Mac mini. When I'm out, I connect my iPhone or iPad to Tailscale and open the same files. **Once the copy finishes, playback no longer depends on Quark Drive or OpenList.**

**Already have videos on your NAS?** Skip to step 3. The first two steps assume OpenList is running on the NAS. Try one episode you have permission to save before copying a whole season. The paths below are examples. Replace anything in angle brackets with your own value and leave out the brackets.

## 1. Check where OpenList saves your files

In DSM, go to **Control Panel → Shared Folder** and create or select a share called `Media`. In File Station, create `Movies` and `TV` inside it. Check that you have enough free space. If you use Container Manager, check the volume mapping for OpenList. The same folder can appear under four different paths.

| Where you look | Example path | What it means |
| --- | --- | --- |
| Synology host | `/volume1/Media/TV` | The folder on disk |
| OpenList container | `/media/TV` | The host's `/volume1/Media` mounted at `/media` with read and write access |
| OpenList web interface | `/Local/TV` | The destination to select when copying |
| VidHub SMB share | `Media/TV` | The folder to select for playback |

In OpenList, go to **Manage → Storage → Add** and select [local storage](https://doc.oplist.org/guide/drivers/local). Set the mount path to `/Local` and the root folder to `/media`. If OpenList runs directly on the NAS, use `/volume1/Media` as the root folder instead. Save, then open `/Local`. You should see both folders.

If the folders are missing, check the [bind mount](https://docs.docker.com/engine/storage/bind-mounts/). If you can see them but can't write to them, check [the permissions of the user running the container](https://doc.oplist.org/guide/installation/docker). Grant write access only where needed and keep the existing configuration volume.

**Test the mapping.** Create an empty folder under `/Local/TV` in OpenList. Refresh `Media/TV` in File Station. Continue only if the same folder appears in both places. Files saved only inside the container won't appear in the share and may disappear when you recreate the container.

## 2. Copy one episode from Quark Drive and verify it on disk

1. Reuse your existing Quark Drive mount if you have one. Otherwise, open **Manage → Storage → Add** in OpenList, select the appropriate [Quark Drive driver](https://doc.oplist.org/guide/drivers/quark) and follow its sign-in instructions. For a standard Quark Drive account, you can use `/Quark` as the mount path and `0` as the root folder ID. Keep cookies, tokens and sign-in QR codes private.
2. In the file list, open `/Quark`. Select one video and its subtitles, choose **Copy**, select `/Local/TV` and confirm. Keep the originals in Quark Drive. **Download** usually saves files to the device running the browser.
3. Check **Manage → Tasks → Copy**. OpenList [copies files between storage locations](https://github.com/OpenListTeam/OpenList/blob/4df9d8dbb9023b534bb9a8763a6da35a6e0e03a9/internal/fs/copy_move.go#L177-L357) one at a time and creates subtasks for folders. Wait for every file to finish, then check the names, count and sizes in File Station under `Media/TV`. A `.strm` file only a few kilobytes in size usually contains a link.

For a whole season, select the season folder and copy it to its parent destination. Copying `Season 1` to `/Local/TV/Show Name` creates `Media/TV/Show Name/Season 1`. To fill gaps later, open the source folder and copy just the missing episodes into the matching season folder. OpenList may skip a folder that already exists.

## 3. Play a video at home over SMB

In DSM, go to **Control Panel → File Services → SMB** and [enable SMB](https://kb.synology.cn/zh-cn/DSM/help/SMBService/smbservice_smb_settings) (Chinese). I recommend SMB 2 as the minimum and SMB 3 as the maximum. Under **User & Group**, create a regular account for playback. In **Shared Folder → Media → Edit → Permissions**, grant it [read-only access](https://kb.synology.cn/zh-cn/DSM/help/DSM/AdminCenter/file_share_privilege) (Chinese). This prevents accidental deletion from the player. Manage OpenList's write access separately.

In VidHub, open **File Sources → ⋯ → Add/Edit File Sources → Add Storage → Network Share → SMB**. On first use, you can also start with **Add** in the media library. Menu names may differ on TVs. See the [VidHub file sources guide](https://zh.vidhub.okaapps.com/file-sources/) (Chinese).

| Setting | At home | Away from home |
| --- | --- | --- |
| Server | `<NAS LAN address>` | `<NAS Tailscale address>` |
| Port | `445` | `445` |
| Username and password | Synology playback account | Same read-only account |
| Path | Leave blank to start | Leave blank to start |

Once connected, open `Media`, select `TV` or `Movies`, name the source and finish setup. **Select only the folders you need.** Adding both a parent and its subfolders can create duplicates. Play the episode directly from the SMB source. Jump to the middle and near the end, checking audio and subtitles.

If a cloud copy with the same name is still in the library, start your test from the new SMB folder under **File Sources**. On a Mac, you can also press `⌘K` in Finder, enter `smb://<NAS LAN address>/Media` and sign in with the same read-only account. This helps distinguish share permission issues from VidHub matching issues.

Follow VidHub's [file naming guidelines](https://zh.vidhub.okaapps.com/vidhub-file-naming-convention/) (Chinese). Examples include `Movie.Title.Year.mkv` and `Show.Name.S01E01.mkv`. After adding videos, press and hold the folder on mobile or right-click it on a Mac, then choose [Rescan](https://zh.vidhub.okaapps.com/use-file-source/) (Chinese).

## 4. Connect remotely with the standalone Tailscale app

1. **On the NAS**, skip installation if Tailscale is already online. Otherwise, follow the [Synology guide](https://tailscale.com/docs/integrations/synology) and download the SPK for your model and DSM version from the [stable releases](https://pkgs.tailscale.com/stable/#spks). For a DS218+ running DSM 7, choose the DSM 7 x86_64 package. In **Package Center → Manual Install**, install it, open Tailscale and sign in.
2. **On your phone or tablet**, install [Tailscale](https://tailscale.com/docs/install/ios), allow it to add a VPN configuration and join the same private network. In the device list, copy the **NAS's** Tailscale address. You don't need an exit node or subnet router to reach this NAS. Keep SMB, DSM and OpenList ports closed to the public internet.
3. **Test away from your home network.** Turn off Wi-Fi on your iPhone and use cellular data. In the [Files app](https://tailscale.com/docs/use-cases/personal-or-at-home-use/access-nas-media-file-servers?tab=ios+%2F+ipados), open **Browse → ⋯ → Connect to Server**. Enter `smb://<NAS Tailscale address>`, choose **Registered User** and sign in with your Synology playback account. Once you can see `Media/TV`, add a remote SMB source in VidHub using the settings in step 3. Test one small folder first.

Keep the existing TV and Mac mini settings. When you're away, check that Tailscale is connected, then choose the remote SMB source. You can test a Wi-Fi-only iPad with a phone hotspot. If you already use Surge, see the [optional Surge setup](SURGE.en.md).

## 5. Estimate the upload speed you need

Using decimal gigabytes, **average bitrate (Mbps) ≈ file size (GB) × 8,000 ÷ duration (seconds)**. A 4.5 GB episode lasting 45 minutes averages about 13.3 Mbps. I allow 1.5 times that rate, so I'd aim for about 20 Mbps of available upload speed at home and download speed on the device I'm watching on. That's a rule of thumb. Bitrate spikes, seeking and simultaneous streams can require more.

At home, playback stays on the local network. Away from home, the NAS uploads the original video and VidHub decodes it on your device. Watching the whole episode over cellular uses roughly the file size in data, plus transfer overhead. Try a smaller file first if you have a data cap.

## 6. Troubleshoot playback

| Problem | What to check first |
| --- | --- |
| Copy fails | Can you open the original on Quark Drive? Check OpenList's copy permissions, write access to the destination and free space. |
| Playback works at home but the remote connection fails | Check that both devices are online and the address belongs to the NAS. Check whether Tailscale access rules and the DSM firewall allow the device to reach TCP port 445. |
| Files can open the share but VidHub can't | Select SMB, leave the path blank and use your Synology account. Leave out the WebDAV path `/dav/`. |
| Video buffers frequently | Try a lower-bitrate file on the same network, then compare with cellular data. A persistent [DERP relay connection](https://tailscale.com/docs/reference/connection-types) may be slower than your home internet speed test suggests. |
