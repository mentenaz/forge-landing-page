Forge Super does not update itself. The built-in updater is switched off in every build, so updates come from the same place you installed from.

## Knowing when there is an update

The first time you start a release build, Forge Super asks whether it may check for updates automatically. If you agree, it asks GitHub once a day whether a newer release exists, and shows a notice when there is one. Nothing is downloaded or installed, and the only request made is to `api.github.com`.

- **Skip This Version** hides the notice for that release. The next release is announced again.
- **Help > Check for Updates** checks right away, and always tells you the result.
- To turn the automatic check off, set `"auto_update": false` in your settings.
- After you update, the first start shows the new version, for example "Updated to Forge Super 1.33.0.72", with a link to what changed.

Builds that did not come from a numbered release (for example one you compiled yourself) have no version to compare, so they never check.

## Stable and edge

Forge Super has two tracks. **Stable** is what the update notice follows: a tested build that has been promoted, and the one on the [latest release](https://github.com/mentenaz/mentenaz.Forge.Super/releases/latest) and in winget. **Edge** is every build made from a new tag, listed on the [Releases](/docs/releases) page. Edge gets changes first and can be rough; stable is a build that has already had some use. The apt repository uses the same split, described under Linux below.

## Windows

Download the installer from the [latest release](https://github.com/mentenaz/mentenaz.Forge.Super/releases/latest) and run it over your existing install. Your settings and data are kept.

## Linux

```sh
sudo apt-get update && sudo apt-get upgrade
```

Every release has a higher package version than the one before it, so apt offers it as a normal upgrade. A new build reaches the [edge channel](/docs/install) straight away; it reaches the stable channel after it has had some use, which is when the update notice announces it.

The repository keeps the last few versions, so if an update does not suit you, you can go back to an earlier one:

```sh
apt list -a forge-super
sudo apt-get install forge-super=1.28.0.47
```

## macOS

Download the newest disk image from the [latest release](https://github.com/mentenaz/mentenaz.Forge.Super/releases/latest), open it and drag the app into **Applications**, choosing **Replace** when asked. Your settings and data are kept. Because it is a new download, macOS asks you to approve it again the first time you open it, as described in the macOS section of [Install](/docs/install).

## What changed

Every release is listed with its changes on the [Releases](/docs/releases) page.
