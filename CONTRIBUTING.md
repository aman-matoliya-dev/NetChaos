# Contributing

Thanks for helping improve NetChaos.

## Local development

1. Clone the repository.
2. Install dependencies with `npm install`.
3. Run the project checks before opening a pull request:

```bash
npm run check
```

## Pull request expectations

- Keep changes focused and consistent with the current architecture.
- Add or update tests for behavioral changes.
- Preserve the public API unless a bug requires an otherwise compatible fix.
- Avoid large refactors or unrelated features.

## Release checklist

Before requesting release approval:

1. Run `npm ci`.
2. Run `npm run check`.
3. Run `npm run test:package`.
4. Run `npm run test:browser`.
5. Run `npm run pack:check`.
6. Verify `npm audit` and `npm ls --all`.
7. Confirm the version and [CHANGELOG.md](./CHANGELOG.md) entry.
8. Inspect the generated tarball and package exports.
9. Obtain maintainer approval.

Do not publish to npm, create tags, or push release commits without explicit maintainer approval.

## Reporting issues

Open a clear issue with reproduction steps, expected behavior, and the relevant environment details.
