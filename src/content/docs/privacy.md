Forge Super has no account and no sign-in, never sends usage data, and uploads no crash reports. This page lists what the app does contact, and when, so you can check it yourself.

It describes the app as of release `v1.34.0.81` (23 December 2026). If you ever see it connect somewhere that is not listed here, please [report it](https://github.com/mentenaz/mentenaz.Forge.Super/issues).

## What stays on your computer

Your code, projects, settings and history stay on your machine. Forge Super does not upload them on its own.

Passwords and tokens are kept in your system keychain (Windows Credential Manager, the macOS Keychain, or the Secret Service keyring on Linux), not in `settings.json`:

- API keys you enter for AI providers
- The GitHub token for each account you sign in to with Helm. Signing the account out removes it.
- Passwords for database connections

The Database panel keeps the rest of each connection (name, type, host, port, user name, database names or SQLite file path), the table and view layout it last read, and your query history in the app's local data. Query history holds the text of the queries you ran, including any values typed into them.

## What the app contacts

| What | Where | When |
| --- | --- | --- |
| Extension list, search and details | `forge.mentenaz-server.com` | When you use the Extensions panel |
| Extension downloads | `github.com` (releases of `mentenaz/extensions`) | When you install or update an extension |
| Update check | `api.github.com` | Only if you agreed to it, at most once a day, or when you choose **Check for Updates** |
| Language servers, runtimes and packages | Their own sources, such as GitHub releases, the npm registry and nodejs.org | When a project needs one and you let it install |
| List of external agents | `cdn.agentclientprotocol.com` | When you use external agents |
| GitHub sign-in and features (Helm) | `github.com`, `api.github.com` | Only when you sign in to GitHub or use Helm |
| Profile pictures and emoji | `avatars.githubusercontent.com`, `github.githubassets.com` | When Helm or your Git history shows them |
| Git clone, fetch, pull and push | The servers your repositories point to | When you, or a feature you use, runs them |
| Database connections | The database servers you enter | When you use the Database panel |
| Rust package details and advisories | `crates.io`, `index.crates.io`, `api.osv.dev` | When you use the Rust or Cargo panels, and when you scan |
| Python package details and advisories | `pypi.org`, `osv.dev` | When you use the Python panels, and when you scan |
| .NET package details | `api.nuget.org`, `azuresearch-usnc.nuget.org` | When you use the .NET or NuGet panels |
| npm search, statistics and advisory text | `registry.npmjs.org`, `api.npmjs.org`, `api.github.com` | When you use the npm panels |
| Python downloads | `raw.githubusercontent.com`, `github.com` (`astral-sh/python-build-standalone`) | When you list or install Python versions |
| Project templates | `downloads.mentenaz-server.com` | When you check for templates or download one |
| AI models and edit predictions | The provider you set up yourself | Only when you use an AI feature |

In each case the server can see your IP address and the request itself, as with any web request. We run only the extension registry and the website at `forge.mentenaz-server.com`, and `downloads.mentenaz-server.com` (project templates and the Linux package repository). The others are run by their own operators, and their policies apply to what they receive.

The extension request tells the registry which extension API versions your build supports, plus any search words or filters you typed.

Package lookups and security scans send package names, and for scans their versions, to the services above. That includes the names of private packages in your project.

The package panels, the Script Runner and flows also run tools such as `npm`, `cargo`, `dotnet` and `pip`, which contact whatever registries your own configuration names. For example, the Node panel runs `npm audit` when it loads a project. Forge Super runs a project's tooling only after you trust the project.

Forge Super does not contact Zed's servers for sign-in, collaboration or AI, because those features are removed or switched off.

## Telemetry and crash reports

- **Usage data** is **never sent**. The `telemetry.metrics` setting still exists, but it has no effect: uploading is switched off in the code, so turning the setting on does nothing. In `dev-v47` and earlier the setting was off by default, but turning it on would have sent usage data to Zed's telemetry endpoint, which is why it was made inert in `dev-v48`.
- **Crash reports** (`telemetry.diagnostics`) show as on in the settings, but release builds of Forge Super have no crash-report destination configured, so nothing is uploaded. Crashes and errors are written to your local log file only.

Your log files are here, and you can read or delete them at any time:

- Windows: `%LOCALAPPDATA%\ForgeSuper\logs\ForgeSuper.log`
- macOS: `~/Library/Logs/ForgeSuper/ForgeSuper.log`
- Linux: `~/.local/share/forgesuper/logs/ForgeSuper.log`

## Turning things off

- To remove AI from the interface completely, set `"disable_ai": true`.
- To stop the daily update check, set `"auto_update": false`.
- To stop an AI provider receiving anything, remove its key in **Settings** > **AI** > **LLM Providers**.

## The website

This page covers the app. The website at `forge.mentenaz-server.com` has its own sign-in and a newsletter, for the previous version of Forge and for mailing list subscribers. They hold the email address you give them for that purpose.

## Questions

Open an issue at [mentenaz/mentenaz.Forge.Super](https://github.com/mentenaz/mentenaz.Forge.Super/issues).
