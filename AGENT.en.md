# Set up NAS Cinema with an AI agent

Start with one episode. Your TV should still play it at home, and your phone should be able to open the same file on the NAS and skip ahead with Wi-Fi off.

## Copy this prompt

On a computer that can reach your NAS, open an agent that can run local commands, such as Codex. Paste the following into a new chat. The NAS Cinema website itself never connects to your devices.

~~~text
Help me set up NAS Cinema using GUIDE.en.md at https://github.com/heely/nas-cinema. First inspect the NAS I specify in read-only mode over an existing SSH connection. Ask for missing details, never passwords or keys.
Use a local episode if available. Otherwise, copy one I choose from Quark Drive with OpenList. Set up read-only SMB playback in VidHub at home and access the same folder through the standalone Tailscale app when away. Keep existing settings and open no public ports.
List missing components, changes and rollback steps. Wait for my approval before backing up and making changes. I’ll handle sign-ins and approvals. Help me test playback and seeking on my phone with Wi-Fi off. Report what passed and what remains unverified.
~~~

Add what you know about these three things. The agent can check software versions and see what’s already installed.

| What the agent needs | What to provide |
| --- | --- |
| Which NAS to use | Give the existing SSH alias on this computer. If you haven’t set up SSH, say “Walk me through the DSM web interface.” |
| Which episode to test | Choose a local file you have permission to play. If it’s still on Quark Drive, name the source file and destination share, such as `Media/TV`. |
| Where you’ll watch | Name the devices and players you use at home and away, such as VidHub on your TV and an iPhone when you travel. |

Limit the agent’s access to the devices, folders and settings needed for this task. If it can’t use your terminal or reach your home network, ask it to walk you through the [setup guide](GUIDE.en.md) one screen at a time. Complete sign-ins, QR scans, two-factor authentication and VPN permissions on your own devices. Keep passwords, cookies, private keys, tokens and full configurations out of chats and public repositories.

## Review the plan

- **Already have the whole video on your NAS?** Skip Quark Drive and OpenList. If you need to copy a file, reuse any existing mounts. Before installing OpenList, check the installation location, free space and destination folder. Copy just one episode, keep the original and check the file size in File Station.
- **Already watching at home?** Keep your existing source. For a new setup, enable SMB 2/3 and give the playback account read-only access to the media folder. Connect VidHub to the NAS over its local network address and test a small folder first.
- **Already using Tailscale?** Check that the NAS and phone are online and on the same private network. Install the app on whichever device still needs it. Leave your router and firewall settings in place and keep exit nodes off. If you use Surge, test the standalone app first, then follow the [Surge guide](SURGE.en.md).

Before approving changes, check where the local backup will go and which services might briefly go offline. Ask the agent to explain the reason and impact of any proposal to rebuild an existing container, overwrite settings or grant broader access.

## Test on your phone

1. Play the episode on your usual device at home to confirm your existing library still works.
2. Turn off Wi-Fi on your iPhone and connect to Tailscale over cellular data. In Files, choose **Browse → ⋯ → Connect to Server**. Enter `smb://<NAS Tailscale address>`, replacing the placeholder with the address of the NAS. Use the read-only Synology account to open the target folder.
3. Add SMB storage in VidHub. Enter just the NAS Tailscale address in the server field, use port `445` unless you’ve changed it, and leave the path blank at first. Select the same folder, start the episode and skip to the middle. If the connection fails, check share permissions. If playback stalls, check [upload speed and relays](GUIDE.en.md).

Tell the agent how the tests went. Ask for a record of the changes, backup location and any failed checks. Even if the NAS shows as online, test playback before calling the setup complete.

## Roll back changes

Disable the new remote media source, disconnect Tailscale on the phone and check that playback at home still works. If you need to undo NAS changes, ask the agent to work backward through the change list and restore only the share permissions, volume mappings and service settings changed during setup. Keep existing devices, packages, videos and configuration volumes intact. If Tailscale is your only way to manage the NAS, confirm another way in before disabling it.

## Publish just the website

The static guide and bandwidth calculator need no access to your NAS. Use this separate prompt to publish a copy of the site.

~~~text
Get the static website from https://github.com/heely/nas-cinema and follow README.md to preview it locally in a separate directory. Check the images, links, copy buttons and bandwidth calculator. Do not connect to my NAS or upload private files. Show me the preview and deployment target for approval before publishing to the static site I specify. Keep the previous version and give me the published URL and rollback instructions.
~~~
