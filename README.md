# Mentenaz Forge Super

The developer cockpit built on [Zed](https://github.com/zed-industries/zed): a native
Rust/GPUI editor that folds database, runtime, package-manager and GitHub tooling into
one app.

→ [Download the latest release](https://github.com/mentenaz/mentenaz.Forge.Super/releases/latest)
→ [Documentation](https://forge.mentenaz-server.com/docs)
→ [Report an issue](https://github.com/mentenaz/mentenaz.Forge.Super/issues)

## Downloads

| Platform | File |
|---|---|
| Windows 10/11 x64 | `Mentenaz-Forge-Super-x86_64.exe` |
| Debian / Ubuntu / Kali | `forge-super_<version>_amd64.deb`, or the apt repository below |
| Linux x64 (tarball) | `forge-super-linux-x86_64.tar.gz` |
| macOS Apple silicon | `Mentenaz-Forge-Super-aarch64.dmg` |
| macOS Intel | `Mentenaz-Forge-Super-x86_64.dmg` |

## Linux (apt)

```sh
curl -fsSL https://downloads.mentenaz-server.com/install.sh | sudo sh
```

The script checks the repository's signing key against a fingerprint built into it, registers
the apt repository and installs the `forge-super` package, so updates arrive with the rest
of the system. Add `-s -- --edge` to get every build instead of stable ones.

## Notes

- The Windows and macOS builds are not code-signed yet. Windows SmartScreen and
  macOS Gatekeeper warn on first run; see the
  [install guide](https://forge.mentenaz-server.com/docs/install).
- The previous Tauri-based Forge is still available at
  [forge.mentenaz-server.com/legacy](https://forge.mentenaz-server.com/legacy).

Mentenaz Forge Super is an unofficial personal fork of Zed, not affiliated with,
endorsed by, or associated with Zed Industries.
