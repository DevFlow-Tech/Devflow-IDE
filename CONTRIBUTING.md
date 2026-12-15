# Contributing to Devflow IDE

Follow the [Mac setup](README.md#build-from-source) in the repository root. The root scripts build Devflow. Documentation inside `code-oss/` also covers upstream products, targets and features that Devflow does not ship.

## Making a change

1. Branch from Devflow's `main` and edit the tracked source. The only copy of the Devflow extension is in `code-oss/extensions/devflow-core/`.
2. Run `node --test scripts/test-project-dispatch.cjs` and any tests for the area you modified. For a desktop change, build the app. The build script checks the workbench dependency boundary.
3. For a packaged smoke test, copy the app from the disk image to a writable test directory, eject the image and run `node scripts/test-workflows.cjs "/path/to/Devflow IDE.app/Contents/MacOS/Devflow"`. This launches an isolated editor profile and a temporary project.
4. Check `git status` and review the staged diff. Submit a focused pull request with a short explanation and test results. Leave local profiles, keys, private project files and build artifacts out of commits.

Never post secrets in issues. Use private vulnerability reporting if available.

## Reviewing Microsoft updates

[UPSTREAM](UPSTREAM) records the last Microsoft source snapshot. It is a reference for maintainers. Normal builds do not read it. The engine version in `code-oss/package.json` is separate from the Devflow release number in `VERSION`.

For an optional comparison, fetch the recorded base and a specific candidate on a clean update branch. Substitute a reviewed full commit ID for the placeholder.

```sh
base=$(cat UPSTREAM)
candidate='REVIEWED_COMMIT_SHA'
git remote add upstream https://github.com/microsoft/vscode.git  # once per clone
git fetch --no-tags --depth=1 upstream "$base"
git fetch --no-tags --depth=1 upstream "$candidate"
git diff --stat "$base" "$candidate"
git diff "$base" "$candidate" -- src/vs/workbench/
```

Review fixes and dependencies before integrating. Apply selected changes under `code-oss/` and preserve Devflow's product settings, disabled features, extension selection, packaging and license notices. For a full update, compare the resulting subtree with the candidate using `git diff "$candidate" HEAD:code-oss`. Update UPSTREAM only when the whole baseline advances. For individual backports, record the original commit in the change description.

Rebuild from a fresh clone and review the installer, tests and third-party notices before tagging a new release. The published v1.0.0 download does not change when source commits land on main.
