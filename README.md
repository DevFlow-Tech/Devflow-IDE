# Devflow IDE

A local-first editor for Apple silicon Macs, built on [Code OSS](https://github.com/microsoft/vscode). Browse projects, edit code, run a terminal, inspect Git changes and debug in one window. The default build leaves out chat, account sign-in, the extension marketplace and cloud sync.

[Download for Mac](https://github.com/DevFlow-Tech/Devflow-IDE/releases/latest/download/Devflow-IDE-mac-arm64.dmg) · [Releases and checksums](https://github.com/DevFlow-Tech/Devflow-IDE/releases) · [Report a bug](https://github.com/DevFlow-Tech/Devflow-IDE/issues)

## Install and update

1. On an Apple silicon Mac, download the DMG and SHA256SUMS from the same release. In that directory run `shasum -a 256 -c SHA256SUMS`.
2. Open the disk image and drag Devflow IDE to Applications. Eject the image before launching the app.
3. This build is locally signed and has no Apple notarization. macOS may block opening it. Review [Apple's guidance](https://support.apple.com/en-us/102445) and proceed only if you trust the source. Never disable Gatekeeper.
4. To update, quit the app and replace it with the latest release. Automatic downloads are disabled. You can watch releases on GitHub.

Language runtimes, compilers and Git may require separate installation. The Projects view may request access to Documents. Open only projects you trust.

## Explore the source

The complete editor lives in [code-oss/](code-oss/). Devflow changes are checked in alongside the code they modify. You can read and edit them immediately after cloning.

| Area | Source |
| --- | --- |
| Devflow projects, commands and theme | [Devflow Core](code-oss/extensions/devflow-core/) |
| Workbench defaults and feature selection | [Devflow contribution](code-oss/src/vs/workbench/contrib/devflow/browser/devflow.contribution.ts) and [desktop entry point](code-oss/src/vs/workbench/workbench.desktop.main.ts) |
| Editor, layout and terminal | [Editor](code-oss/src/vs/editor/), [window components](code-oss/src/vs/workbench/browser/parts/), [terminal](code-oss/src/vs/workbench/contrib/terminal/) |
| Product identity and packaging | [Product settings](code-oss/product.json), [artwork](assets/), [Mac scripts](scripts/) |
| Built-in extensions and CLI | [Extensions](code-oss/extensions/), [Rust CLI](code-oss/cli/) |

The tree includes upstream tools and features that the Mac build excludes. The [v1.0.0 tag](https://github.com/DevFlow-Tech/Devflow-IDE/tree/v1.0.0) preserves the original patch-based layout for anyone rebuilding that release.

## Build from source

Use an Apple silicon Mac with Xcode Command Line Tools, Git, Python 3 and Node.js 24.18.0 (including npm). Allow space for the editor checkout and native dependencies.

```sh
git clone https://github.com/DevFlow-Tech/Devflow-IDE.git
cd Devflow-IDE
./scripts/bootstrap.sh
./scripts/install-dependencies.sh
node --test scripts/test-project-dispatch.cjs
./scripts/build-app.sh
./scripts/package-mac.sh
```

The disk image and checksum are in `dist/`. Run bootstrap once per fresh clone. It downloads eight external language and theme extensions and checks each archive against [extensions.lock](extensions.lock). Building still requires network access for npm packages, Electron and other dependencies. The editor source is already in this repository.

For development run `./scripts/watch.sh`, then `./scripts/run-dev.sh` in another terminal after compilation. Edit the files in `code-oss/` directly. See [Contributing](CONTRIBUTING.md) for tests and optional upstream updates.

## License

Devflow code is [MIT licensed](LICENSE). Code OSS retains [Microsoft's license](LICENSE-Code-OSS.txt) and [third-party notices](ThirdPartyNotices.txt). See [bundled tools](THIRD_PARTY.md). Devflow names, logos and icon artwork are reserved for DevFlow. The MIT grant excludes those assets. Rebrand redistributed forks. Devflow IDE is independent of Microsoft.

## Maintainers

Change VERSION and RELEASE.md together. Run the Mac distribution workflow manually on the reviewed revision. The workflow creates a review artifact with read-only repository access. Scan the extracted app and source, test on a separate Mac, then attach both files to the corresponding GitHub release. Keep the DMG filename stable so the website download continues to work.
