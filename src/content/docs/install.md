Mentenaz Forge Super runs on Windows and on Debian-based Linux (Debian, Ubuntu, Kali) on 64-bit x86. There is also an early build for Macs with Apple silicon, described in the macOS section below.

## Windows

Download `Mentenaz-Forge-Super-x86_64.exe` from the [latest release](https://github.com/mentenaz/mentenaz.Forge.Super/releases/latest) and run it. The installer puts Forge Super in your user profile, so it does not need administrator rights.

### winget

Forge Super is in the Windows Package Manager community repository as `Mentenaz.Forge.Super`:

```powershell
winget install Mentenaz.Forge.Super
```

To update a copy installed this way, or with the installer:

```powershell
winget upgrade Mentenaz.Forge.Super
```

winget offers stable releases only. Each one is reviewed by Microsoft before it appears, so a new release can take a while to reach winget. The installer from the [latest release](https://github.com/mentenaz/mentenaz.Forge.Super/releases/latest) is always the newest stable build. If winget cannot find the package, run `winget source update` and try again.

## Linux

Run the installer script as root:

```sh
curl -fsSL https://downloads.mentenaz-server.com/install.sh | sudo sh
```

It checks the signing key of the Mentenaz package repository against a fingerprint built into the script, registers the repository with apt, and installs the `forge-super` package. To register the repository without installing anything yet:

```sh
curl -fsSL https://downloads.mentenaz-server.com/install.sh | sudo sh -s -- --repository-only
```

Then start it with:

```sh
forge-super
```

Because Forge Super comes from an apt repository, it is updated with the rest of your system. See [Updating](/docs/updating).

### Stable and edge

The repository has two channels. The installer sets you up on **stable**, which only receives a build after it has been tried and approved. If you would like every build as soon as it is made, and do not mind the occasional rough one, register **edge** instead:

```sh
curl -fsSL https://downloads.mentenaz-server.com/install.sh | sudo sh -s -- --edge
```

To go back, run the installer again without `--edge`.

## macOS

macOS support is new. The build is not code-signed or notarized by Apple, and it has had very little testing on real Macs, so expect rough edges. There is a disk image for Macs with Apple silicon (M1 or newer) and one for Intel Macs. The Intel image is built in a run of its own, from an Apple silicon machine, and has never been run on a real Intel Mac, so treat it as the less tested of the two. A release can come out without it if that run does not finish.

1. Download `Mentenaz-Forge-Super-aarch64.dmg` (Apple silicon) or `Mentenaz-Forge-Super-x86_64.dmg` (Intel) from the newest release that has it. The [download page](/#download) links both. GitHub sometimes has no free macOS runner, so the newest release can come out without a Mac build. If the [latest release](https://github.com/mentenaz/mentenaz.Forge.Super/releases/latest) has no `.dmg`, open the [list of releases](https://github.com/mentenaz/mentenaz.Forge.Super/releases) and take the newest one that does.
2. Open it and drag Mentenaz Forge Super into **Applications**.
3. The first time you open it, macOS blocks it with a message that Apple could not verify it. Open **System Settings**, go to **Privacy & Security**, scroll to the message about Mentenaz Forge Super and choose **Open Anyway**. On macOS 14 and earlier you can instead right-click the app and choose **Open**.

If you prefer Terminal, this removes the block in one step, and you can then open the app as usual:

```sh
xattr -cr "/Applications/Mentenaz Forge Super.app"
```

macOS asks only once for each downloaded copy. After that the app opens like any other and can be kept in the Dock. A newer download asks again.

## If it does not start

On Linux, the most common cause is graphics. See [Linux and graphics troubleshooting](/docs/linux).

On macOS, the message that Apple could not verify the app is the first-open check described above. If the app opens and then quits, or never opens, please report it together with any message you see, since macOS support is new.
