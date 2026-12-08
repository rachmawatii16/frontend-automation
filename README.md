# SamosirGo frontend automation tests

An automated UI testing project for SamosirGo, built using Playwright and Cucumber approach.

## Setup

```powershell
npm install
npx playwright install chromium
```

The tests use `https://samosirgo.web.id` by default. Override the target with
`$env:BASE_URL` before running a test command.

## Running tests

Run the complete suite (headed by default):

```powershell
npm test
```

Run one feature:

```powershell
npm run test:home
npm run test:explore
npm run test:saved
npm run test:profile
```

Filter scenarios by name. Cucumber treats the value as a regular expression;
anchors select an exact scenario name:

```powershell
npm test -- --name "^Scenario name$"
npm run test:explore -- --name "^Scenario name$"
```

Run the full suite headlessly, or combine a feature profile with headless mode:

```powershell
npm run test:headless
npm run test:explore -- --profile headless
```

## Reports and diagnostics

Generate the full-suite HTML report:

```powershell
npm run test:report
```

Open the generated report in the default browser:

```powershell
Start-Process .\test-results\cucumber.html
```

Combine reporting with headless mode or a feature selection by adding profiles:

```powershell
npm run test:headless -- --profile report
npm run test:explore -- --profile headless --profile report
```

The report is written to `test-results/cucumber.html`. Each reporting run
overwrites that HTML file. Cucumber writes external attachments beside it;
keep those `attachment-*` files alongside the report to view screenshots and
traces. Existing attachment files are not automatically removed by a later run.
Screenshot and trace files also accumulate under their respective subdirectories;
remove generated files manually when they are no longer needed.

Failed scenarios save screenshots to `test-results/screenshots/`. They are
attached to the HTML report when a report profile is enabled. Playwright tracing
is opt-in and saves traces only for failed scenarios:

```powershell
npm run test:trace
npm run test:explore -- --profile trace
npm run test:explore -- --profile headless --profile report --profile trace
```

Open a saved trace with Playwright's trace viewer:

```powershell
npx playwright show-trace "test-results/traces/<trace-file>.zip"
```

Generated reports, screenshots, and traces under `test-results/` are ignored
by Git and are not committed automatically.
