# Bundled language tools

Devflow bundles a fixed set of open-source language components. They are part
of the application image and do not require an extension marketplace.

| Component | Version | Publisher | SHA-256 |
| --- | ---: | --- | --- |
| Svelte | 110.3.0 | svelte | `94f0e488c4ea7784b29c4616b1c13ce60989df59bdfcd53dfaf6ad9acfe07a57` |
| Prettier | 12.4.0 | esbenp | `fb730ea4306d09cdc0a3aaa9e9baae28058cc97a4fbfce8b056b377a0639a9fe` |
| BasedPyright | 1.39.9 | detachhead | `23272e8fb117cd1c1582fa64d0a5daddd370dab2f6d439c6e2886a204c52e86a` |
| Python | 2026.4.0 | ms-python | `232aeafb01f069824fdd92d3e628c1c442bbcfa1d3cc945ff97076340bb2b4a6` |
| Python Debugger | 2026.6.0 | ms-python | `3425b5251b0f0642b569e64397effe72ab141d138abd966b567041baa5609b4b` |
| Ruff | 2026.66.0 | charliermarsh | `652cf695fbe11c4bcae85432b3baf70f8bc2520dc13bbc5dd95b3600c8b1f227` |
| clangd integration | 0.6.0 | llvm-vs-code-extensions | `32030694fa6c0ef438f4e4219f84677cd32f603c7faa4c71a283efc1f5b51751` |
| Material Icon Theme | 5.37.0 | PKief | `ade9adefe3909cea92aed52850ddd00975d1dc1b62fe558831f6fb8b88f7c3ce` |

The archives were retrieved from Open VSX and verified against the SHA-256
files published beside each archive. Material Icon Theme was retrieved from
its official GitHub release. Source repositories and license files are included
in each component's metadata. Devflow uses the Apple clangd already provided by
Xcode at `/usr/bin/clangd`.
