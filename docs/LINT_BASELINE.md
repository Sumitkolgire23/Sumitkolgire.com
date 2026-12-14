# ESLint Baseline (`eslint-suppressions.json`)

`eslint-suppressions.json` records pre-existing ESLint violations that existed when strict flat-config rules (`eslint.config.mjs` with `eslint-config-next` TypeScript and React Compiler rules) were adopted.

## Rules

1. **This file must only shrink.** Never add new suppressions or suppress new security-critical code.
2. **All new and modified code must pass `eslint` cleanly** (`npx lint-staged` enforces `--max-warnings=0` on staged files, and `npm run lint` runs `eslint .` in CI).
3. After fixing pre-existing lint errors in an old file, prune stale suppressions with:

```bash
npx eslint . --prune-suppressions
```
