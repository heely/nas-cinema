# NAS Cinema · Connect to your home NAS with Surge for iOS

If you already use Surge, you can access your Tailscale network while keeping your usual routing rules. If the standalone Tailscale app suits you, you can skip this guide.

First, turn off Wi-Fi on your iPhone and use cellular data with the [standalone Tailscale app](GUIDE.en.md). Play a video in VidHub, try skipping ahead and make a note of the working media source. In Surge, keep using the NAS's **Tailscale address**, port and shared folder. The NAS's local address won't automatically work away from home.

## 1. Merge the settings into your profile

Interactive sign-in and automatic routing require Surge for iOS 5.21 or later. If your Tailscale network requires device approval, use 5.22 or later. Back up your current profile and any local files it references. The [configuration snippet](surge-snippet.txt) below is only for merging into an existing profile.

~~~ini
[Proxy]
Home-Tailscale = tailscale, section-name=home-tailnet

[Tailscale home-tailnet]
interactive-login = true
hostname = surge-iphone
auto-add-magic-dns-rule = true
~~~

- **Single file.** Add the `Home-Tailscale = …` line to your existing `[Proxy]` section. Keep just one `[Proxy]` section. Append the entire `[Tailscale home-tailnet]` section to the end of the main profile.
- **Split profile.** If the main profile's `[Proxy]` section contains only `#!include Nodes.dconf`, leave that line in place. Add the policy line to `[Proxy]` in the local file it references. Append the entire `[Tailscale home-tailnet]` section to the main profile. Including `[Proxy]` alone doesn't bring in other sections.
- **Read-only profile.** Remotely managed or multi-file profiles may restrict editing. Start with an editable local copy and check that you can open the policy editor. Keep private profiles out of public repositories.

Check for existing policies or sections with the same name before adding anything. After signing in, keep `section-name` and the section name identical. Renaming them may require you to authorize the device again.

## 2. Authorize Surge on your iPhone

1. Disconnect the standalone Tailscale app and leave it signed in. Only one of the two apps can run the system VPN at a time on iOS.
2. Load the updated profile in Surge. In the profile's proxy list, edit **Home-Tailscale** and choose interactive or web sign-in. Menu labels vary by version.
3. On the authorization page, select the Tailscale network your NAS belongs to and confirm the new device. Surge registers a separate device identity. If approval is pending, ask the administrator to review and approve the new device in [Machines](https://login.tailscale.com/admin/machines).
4. Save the profile and start Surge in rule-based mode. Leave the underlying proxy set to `DIRECT` and turn off the DERP-only option. You don't need to configure an exit node, accept inbound connections or advertise subnet routes.

`interactive-login = true` uses the sign-in state stored on your device. Pasting the line won't open the sign-in page automatically. Authorize each device separately and leave `auth-key` out of the snippet. Keep authorization links, account details, device addresses and any logs or screenshots containing credentials private.

## 3. Test playback

Stay on cellular data with only Surge connected. Wait for the policy status to show `ready`. Open the existing remote source in VidHub, play a video and try skipping ahead.

Automatic routing matches Tailscale addresses and MagicDNS suffixes for **all devices visible to you** on the private network. You don't need to add a rule for the entire address range. To limit which devices and ports you can reach, use Tailscale access policies. Give the player an account with read-only access to the media folder.

| Problem | What to check first |
| --- | --- |
| The policy stays in the connecting state | Confirm that sign-in finished. Check whether Surge routes the control server connection back through Home-Tailscale itself. Keep this policy out of general internet proxy groups. |
| The NAS appears but the folder won't open | Check the media source address and the new device's permissions. For SMB, check shared folder permissions. For WebDAV, check the port and path. |
| Video buffers | Check the connection path to the NAS in the policy status. Direct connections are usually faster. A persistent DERP relay connection can limit throughput. Also check your home upload speed. |

## Switch back to the standalone app

Stop Surge, reconnect to the same private network in the standalone Tailscale app and use the same remote media source. To undo your edits, restore the main profile and its referenced files from your backup. If you no longer use Surge for this connection, identify and remove only the Surge device in Machines. Keep the NAS and standalone app entries.

## Official documentation

- [Surge Tailscale policy, interactive sign-in and status](https://manual.nssurge.com/policies/tailscale.html)
- [Surge profile format and section includes](https://manual.nssurge.com/profile/format.html)
- [Tailscale compatibility with other VPNs](https://tailscale.com/docs/reference/faq/other-vpns)
- [Direct and relayed Tailscale connections](https://tailscale.com/docs/reference/connection-types)
