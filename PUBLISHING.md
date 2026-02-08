# Publishing to npm

How to publish the React Memory Monitor packages so they are publicly installable.

## Prerequisites

1. **npm account** – [Sign up](https://www.npmjs.com/signup) if you don’t have one.
2. **Login locally**:
   ```bash
   npm login
   ```
   Use your npm username, password, and (if enabled) OTP.

3. **Scoped package access** – These packages use the scope `@react-memory-monitor`. The first time you publish a scope, you must make it public (free for scoped packages):
   ```bash
   npm access public @react-memory-monitor/core
   ```
   Or publish the first package with `--access public` (see below).

## What gets published

Only the **packages** are published (not the root or `apps/demo`):

| Package | npm name | Depends on |
|--------|----------|------------|
| core | `@react-memory-monitor/core` | — |
| stores | `@react-memory-monitor/stores` | core |
| react | `@react-memory-monitor/react` | core |
| gui | `@react-memory-monitor/gui` | core |
| babel-plugin | `babel-plugin-react-memory-monitor` | — |

Publish **order** (dependencies first): **core** → **stores**, **react**, **gui** (any order) → **babel-plugin**.

## One-time setup in each package

Each publishable package should have:

1. **`"files": ["dist"]`** – so only the built output is published (no `src/`, tests, etc.).
2. **`"publishConfig": { "access": "public" }`** – so the scoped packages are public (no need to pass `--access public` every time).
3. **Optional**: `repository`, `homepage`, `bugs` – for the npm page and `npm home`.

Internal dependencies use `workspace:^` so that when published they become a semver range (e.g. `^0.1.0`) instead of an exact version.

## Steps to publish

### 1. Build everything

From the repo root:

```bash
pnpm install
pnpm run build
```

### 2. Bump version (if you’re releasing a new version)

Edit `version` in each package’s `package.json` (e.g. `0.1.0` → `0.1.1`), or use a tool like [changesets](https://github.com/changesets/changesets) to manage versions.

### 3. Publish in order

From the repo root you can publish one by one:

```bash
cd packages/core    && npm publish
cd ../stores        && npm publish
cd ../react         && npm publish
cd ../gui           && npm publish
cd ../babel-plugin  && npm publish
```

Or use pnpm from the root (publish only packages that aren’t private):

```bash
pnpm publish -r --filter './packages/*'
```

- **First time** for a scoped package, use:
  ```bash
  cd packages/core && npm publish --access public
  ```
- If you see **“402 Payment Required”**, the scope is still private; run:
  ```bash
  npm access public @react-memory-monitor/core
  ```
  and try again.

### 4. Verify

```bash
npm view @react-memory-monitor/core
npm view @react-memory-monitor/react
# etc.
```

Or install in another app:

```bash
npm install @react-memory-monitor/react @react-memory-monitor/gui
```

## Unpublishing / deprecation

- **Unpublish**: only possible within ~72 hours and can break installs; avoid if others depend on it.
- **Deprecate** (preferred):
  ```bash
  npm deprecate @react-memory-monitor/react@"0.1.0" "Use 0.2.0 instead"
  ```

## Using a CI/CD flow (optional)

To publish automatically on release (e.g. on Git tag or from GitHub Actions):

1. Create an **npm automation token** (npm → Account → Access Tokens → “Automation” or “Publish”).
2. Add the token as a secret (e.g. `NPM_TOKEN`) in your CI.
3. In CI: `npm config set //registry.npmjs.org/:_authToken $NPM_TOKEN`, then run the same build + publish steps above (often with a version bump from a tag or changesets).

This keeps publishing from your machine optional and makes releases repeatable.
