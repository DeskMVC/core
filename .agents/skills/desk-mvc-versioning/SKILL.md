---
name: desk-mvc-versioning
description: Choose DeskMVC package versions and publish or resume npm releases, including independent patch releases within a shared major and minor version.
---

# DeskMVC versioning and releases

- Use semantic versions in the form MAJOR.MINOR.PATCH. From 0.17.0, a major release is 1.0.0, a minor release is 0.18.0, and a patch or point release is 0.17.1.
- All public DeskMVC packages must share the same major and minor version. Advance those components together across the release set only when explicitly requested.
- Individual packages may advance their patch versions independently only while preserving compatibility with every released patch in the shared major and minor line. Release only changed packages when this condition holds.
- A patch must work with the baseline version of every DeskMVC dependency in its minor line. It cannot require a newer patch of another DeskMVC package. For example, 0.17.2 must remain compatible with 0.17.0 of another package and cannot require 0.17.5. If packages conflict at any patch version within the same minor, or a change requires functionality introduced after the minor baseline, release a new minor across the entire package set. Check runtime, optional, and peer dependencies, including the dependency ranges in packed manifests.
- Before publishing, compare local manifests with the versions available on npm. Keep workspace dependencies and the CLI's bundled templates compatible with the actual published versions. The existing `scripts/publish.mjs` updates all package versions together. Use it for a coordinated release; for a selective patch, publish the affected packages in dependency order without bumping unrelated packages.
- Pack and verify the intended packages before publishing. When an npm release is interrupted, verify which exact package versions already exist and resume only missing ones. Never reuse a published package version for different contents.
- If authentication is requested, let the user approve it and continue monitoring the release until the requested packages are visible on npm.
