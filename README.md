# SamosirGo frontend automation tests

The Cucumber suite includes a profile language scenario and a destination-save
scenario from the Explore page.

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
