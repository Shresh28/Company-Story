# Company Story Dashboard

## Run locally

```sh
npm install
npm run dev
```

Use Node.js 20.19+ or 22.12+ as supported by the installed Vite version.
Run `npm test` for the processing and rendering tests.

## Production build

```sh
npm test
npm run build
npm run preview
```

Deploy the generated `dist/` directory to a static host. The default build
expects the site at the host root. For a subdirectory, set Vite's `base` to
that path before building. The dashboard does not require a backend.

## Data processing

The source is `src/data/filings.json`. The shared snapshot in
`src/data/dashboardData.js` is built by `src/lib/processFilings.js`.
The processor keeps a copy of every original record in `rows[].raw` and gives
each record a processing status.

- Dates are validated and converted to ISO calendar dates. Account amounts
  are converted from rupees, lakhs or crores to whole INR.
- Matching IDs with identical content after date normalization are marked
  duplicate. Conflicting IDs retain the first valid record and raise an error.
- For each financial year, an explicitly revised account takes precedence.
  Multiple unmarked accounts or multiple revisions are flagged for review.
  Within the preferred group, the latest filing is selected.
- Margin is profit divided by revenue. Revenue change uses the immediately
  preceding financial year. Missing years and zero denominators produce null
  metrics where appropriate.
- Missing accounts, unusual revenue, and possible loan chronology problems
  are flagged without changing source values. The revenue warning uses a
  tenfold difference from both adjacent years. Loan matching uses lender and
  amount and may require verification.
- Directors are inferred from the available incorporation and director events.
  Shareholder counts reflect only the available annual returns.

The snapshot exposes `overview`, `financials`, `timeline`, `returns`,
`funding`, `rows` and `issues` for the dashboard sections.
The Filing Explorer retains duplicate and superseded records for inspection.

The tests check the supplied JSON against its original SHA256 and verify
financial values and issue references against the source records. Layout
fixtures in `tests/fixtures/` cover empty, invalid and long input during
development. They are excluded from the production build.
