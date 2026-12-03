# SamosirGo frontend automation tests

The Cucumber suite includes feature home, explore, saved, and profile.

## Setup

```powershell
npm install
npx playwright install chromium
```

## Run

```powershell
npm test
```

The tests use `https://samosirgo.web.id` by default. Override the target with
`$env:BASE_URL` before running `npm test`.
