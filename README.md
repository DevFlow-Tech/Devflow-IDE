# Devflow IDE

A local-first editor for Apple silicon Macs, built on [Code OSS](https://github.com/microsoft/vscode). Browse projects, edit code, run a terminal, inspect Git changes and debug in one window. The default build leaves out chat, account sign-in, the extension marketplace and cloud sync.

[Download for Mac](https://github.com/DevFlow-Tech/Devflow-IDE/releases/latest/download/Devflow-IDE-mac-arm64.dmg) · [Releases and checksums](https://github.com/DevFlow-Tech/Devflow-IDE/releases) · [Report a bug](https://github.com/DevFlow-Tech/Devflow-IDE/issues)

## Install and update

1. On an Apple silicon Mac, download the DMG and SHA256SUMS from the same release. In that directory run `shasum -a 256 -c SHA256SUMS`.
2. Open the disk image and drag Devflow IDE to Applications. Eject the image before launching the app.
3. This build is locally signed and has no Apple notarization. macOS may block opening it. Review [Apple's guidance](https://support.apple.com/en-us/102445) and proceed only if you trust the source. Never disable Gatekeeper.
4. To update, quit the app and replace it with the latest release. Automatic downloads are disabled. You can watch releases on GitHub.

Language runtimes, compilers and Git may require separate installation. The Projects view may request access to Documents. Open only projects you trust.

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

The disk image and checksum are in `dist/`. Bootstrap fetches the Microsoft commit in `UPSTREAM`, applies `devflow.patch`, copies the Devflow extension and icon, and verifies all eight VSIX downloads against `extensions.lock`. Use a fresh directory for each bootstrap. The engine retains its own Code OSS version for extension compatibility.

For development run `./scripts/watch.sh`, then `./scripts/run-dev.sh` in another terminal after compilation. Edit the tracked `devflow-core/` sources and sync them into `code-oss/extensions/devflow-core/` before rebuilding. For workbench changes regenerate the patch against UPSTREAM with new files included. Keep credentials, generated dependencies and machine-specific paths out of pull requests. Report security problems privately through GitHub's security reporting feature if enabled. Never include credentials or private project data in issues.

## License

Devflow code is [MIT licensed](LICENSE). Code OSS retains [Microsoft's license](LICENSE-Code-OSS.txt) and [third-party notices](ThirdPartyNotices.txt). See [bundled tools](THIRD_PARTY.md). Devflow names, logos and icon artwork are reserved for DevFlow. The MIT grant excludes those assets. Rebrand redistributed forks. Devflow IDE is independent of Microsoft.

## Maintainers

Change VERSION and RELEASE.md together. Run the Mac distribution workflow manually on the reviewed revision. The workflow creates a review artifact with read-only repository access. Scan the extracted app and source, test on a separate Mac, then attach both files to the corresponding GitHub release. Keep the DMG filename stable so the website download continues to work.
