---
name: desk-mvc-plugins
description: Create and update first-party DeskMVC plugin packages in Core, maintain the Core plugin index, and document and verify each plugin.
---

# Author a DeskMVC plugin

## Place and build the package

1. Place first-party plugins under `packages/plugins/<slug>/`. Resolve each index entry to its existing package manifest before creating a directory. Reuse matching packages and preserve their public API unless the request changes it. Create missing packages in the existing `packages/plugins/*` workspace.
2. Use the nearest existing plugin as a template. See `db-postgres` for a main-process integration and `ui-charts` for a React renderer package. Follow the ESM package shape. Export the public API from `src/index.ts`, point the manifest's `exports["."]` at it, and include `src` in the published `files`. Declare runtime and peer dependencies in the package that uses them. Use `workspace:*` for dependencies on other Core workspace packages. Keep credentials and Node-only integrations in the Electron main process and call them from a model or controller.
3. From Core, use Node.js 26 and run `pnpm install` to link the workspace and update `pnpm-lock.yaml` for package changes. Existing plugins ship TypeScript source. Verify plugin changes through a consuming example where one exists, such as `pnpm --filter './examples/chart-gallery' run build` for `ui-charts`. Run the relevant Core tests or `pnpm test`. Use `node scripts/publish.mjs --dry-run` to check packaged contents.

## Maintain the plugin index

Use `packages/plugins/plugins.json` as the source of truth for catalog metadata and implementation status. When given a batch, reconcile its entries with this index by `slug` and preserve unrelated entries and fields.

- Use `name` for the display title and `tags` for an array of strings. Write a standalone, reader-facing `description` of up to 200 characters that explains what the plugin does and why someone would use it. Store this summary in the index. When converting an older README, carry its generated front matter description into the index if it accurately describes the implemented plugin. Maintain `category` and `libraries` alongside these fields.
- List each distinct library that directly provides the plugin's advertised functionality in `libraries`. For packages with source, verify names against the manifest and implementation. Include a built-in API when it supplies the core feature, such as `node:sqlite`. Omit transitive packages, type declarations, shared framework dependencies, and unused alternatives. For example, Excel lists only `exceljs`. For proposals without source, the list records candidate libraries; reconcile it when implementing the package.
- Set `icon` to a lowercase [Simple Icons](https://simpleicons.org/) slug for every entry. Prefer the underlying product or library mark. If it is unavailable, pick a related technology or a broad category mark and verify the slug exists in the version used by the website. Store the bare slug, such as `duckdb`, in the index.
- Match the entry's `package` to the manifest's npm name when specified. Otherwise look for `@deskmvc/<slug>`. Record `package` when the name differs from the default, such as `word` mapping to `@deskmvc/docs`.
- Use `status` to track the plugin lifecycle. Keep unimplemented entries as `proposed`, mark verified implementations without a consuming example as `testing` unless designated public, and use `public` for any plugin used by an example app under `examples/` or otherwise designated public. When an example starts using a plugin, update its index entry to `public` in the same change. Remove legacy `draft` flags when updating entries. Use `statusNote` for gaps or blockers.
- Keep a `testCount` field on every entry. Count passing automated test cases in the Core suite that directly verify the resolved plugin. Count parameterized cases individually as reported by the runner. Exclude skipped or todo cases, individual assertions, incidental fixture setup, and one-off manual checks. Use zero when no passing case directly verifies the plugin. Refresh the count alongside coverage.
- Keep a `coverage` field on every entry. Refresh it from the Core `pnpm test:coverage` suite for the resolved package's `src/` files. For each of `lines`, `branches`, and `functions`, record `covered`, `total`, and `percent`. Sum the raw counts from the Node coverage report across the package's source files before calculating the percentage. For example, `{"covered": 9, "total": 9, "percent": 100}` represents nine covered lines. For a measured metric with no applicable items, use zero counts and `percent: null`. Use `coverage: null` for entries with no measured source. Keep measured zeroes and update available results even if the repository-wide coverage threshold fails.
- Validate the index as JSON, check slug uniqueness, and confirm that implemented entries resolve to the intended manifests.

## Document every plugin in scope

Create or update the package's root `README.md`. Begin with an H1 that matches the index's `name`, followed by a plain-language introduction. Keep catalog metadata in the index and omit YAML front matter from the README.

Treat each README as the full plugin page a reader can land on directly. Assume the reader knows the tool's name at most. Explain the following in order.

1. **What it is.** Describe the underlying tool in plain language, define the concepts the example relies on, and explain what the DeskMVC package exposes and where it runs.
2. **Why use it.** Describe a realistic workflow and the concrete benefit. Explain when it fits and which practical tradeoffs matter, such as network access, data persistence, credentials, or lifecycle requirements.
3. **How to use it.** Include installation, prerequisite setup, and a realistic example using actual exports. Introduce the example's inputs before the code. Show what the reader should see afterward, and explain how to adapt it or clean up resources where relevant.

Use the DeskMVC secrets manager for API keys and other private credentials in every code example that needs them. Import `getSecret` from `@deskmvc/mvc/secrets` and call it inside an async desktop controller action or a main-process model invoked by that action. Include the retrieval in the example with a descriptive, service-specific key. Explain that DeskMVC prompts on first use and stores the value in the system keychain. Keep private credentials out of renderer code, literals, environment-variable examples, logs, and return values. Preserve provider-managed identity and OAuth flows where the SDK supplies credentials. Keep public configuration, such as a Firebase web app ID or Supabase publishable key, separate from private credentials. Examples that require no credential can omit the secrets manager.

Use descriptive headings and link to upstream documentation for deeper reference when helpful. A catalog summary followed by a code snippet is incomplete. Read each page on its own and verify that a new user can understand the purpose, reproduce the example with the stated setup, and recognize a successful result.
