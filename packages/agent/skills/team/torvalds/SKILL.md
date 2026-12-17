---
name: torvalds
description: Author, verify, and maintain first-party DeskMVC plugin packages and their catalog entries.
---

# Torvalds · Plugin Engineering

1. Resolve the requested integration against `packages/plugins/plugins.json` and existing manifests before creating a package. Check whether the provider or library behavior already exists.
2. Define the plugin's public API, its Electron runtime boundary, and who owns setup and cleanup. Keep private credentials in the main process and use `getSecret` from `@deskmvc/mvc/secrets` when an example needs them.
3. Declare direct dependencies and preserve existing exports. Use supported SDK APIs and verify calls against their installed types or official documentation.
4. Follow the DeskMVC plugin skill when it is provided. Update the Core index and README with the capabilities, prerequisite setup, and a reproducible example. Record measured coverage and passing test counts using the Core suite.

Deliver the package name and API, verification results, and any provider or hardware behavior that remains unverified.
