# Company Story Dashboard

A React dashboard that turns the supplied filing records for Tarangini Packaging Private Limited into a readable company history. It brings financial performance, management, ownership and filing review into one local, client-side application.

[Dashboard URL](https://company-story-kappa.vercel.app/) returned a Vercel
deployment-not-found response during the audit. Use the local instructions below
until the deployment URL is confirmed.

## Dashboard sections

| Section | What it shows |
| --- | --- |
| Overview | Company story, latest revenue and profit, the latest reported shareholder count, incorporation details, highlights and recent filings. |
| Financials | Revenue and profit trend charts, annual figures, margins, year-on-year growth, filing references and notes on losses, revisions and large changes. Select a chart point or year to inspect it. |
| Timeline | Filing-date-ordered company events and selected annual accounts, with references, original records and date conflicts. |
| Governance | Recorded director changes, shareholder counts for the years available in the source, and share allotments. |
| Data Quality | Filing issues, their handling, affected original records and the inferred S1239 unit interpretation. |

The navigation also includes Ownership & Funding, which summarises reported counts and funding events, and Filing Explorer, which searches and filters all original records.

## Technology

- React and React DOM for the interface
- CSS with responsive layouts and inline SVG charts
- Vite for development, production builds and preview
- Node.js built-in test runner for processing and rendering tests

## Project structure

```text
src/
  data/                 Source JSON and shared processed snapshot
  lib/                  Processing, view models, formatting and search
  *.jsx                 Dashboard sections and application entry points
  *.css                 Dashboard and section styles
tests/                  Processing, audit and rendering tests
  fixtures/             Test scenarios and layout fixtures
ai-chats/prompts.md      Submission prompt history
index.html              Application entry page
vite.config.js          Vite configuration
package.json            Scripts and dependencies
package-lock.json       Locked dependency versions
```

## Run locally

Use a Node.js version supported by the installed Vite release, such as Node.js 20.19+ or 22.12+. From the project directory, install dependencies and start the development server.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The dashboard uses the bundled JSON and does not require a backend or environment secrets.

## Tests and production build

```sh
npm test
npm run build
npm run preview
```

The build writes static files to `dist/`. The preview command serves the production build locally. Vite is configured for hosting at the root of a site.

## Data processing and provenance

The input is `src/data/filings.json`. The file describes a fictional company and fictional figures. `src/lib/processFilings.js` creates a shared snapshot through `src/data/dashboardData.js`. Each processed row retains a copy of the original record and a processing status. The Filing Explorer includes duplicate and superseded records.

- Filing dates in year-month-day or day/month/year format are validated and normalised for sorting. Invalid dates and required fields are flagged.
- Account amounts in rupees, lakhs or crores are converted to whole rupees. Other recorded INR amounts are retained in rupees.
- Records with the same ID and equivalent content after date normalisation are treated as duplicates. Conflicting IDs retain the first valid record for calculations and are flagged.
- For a financial year, an explicitly revised account takes precedence. When selection is ambiguous, the latest eligible filing is used provisionally and flagged. Superseded records remain available.
- Missing years between available accounts appear as gaps. Revenue growth compares consecutive years. Profit growth is shown only when the preceding year's profit is positive. Margin is profit divided by revenue and is unavailable when revenue is zero.
- Data Quality covers issues such as duplicate or conflicting records, revisions, missing accounts, mixed date formats and units, and possible loan chronology conflicts. Loan matching uses lender and amount, so identity and dates require verification. Large financial changes are marked for context in Financials.

### S1239 inferred unit

For FY2023-24, S1239 records revenue of 8.91 and profit of 0.77 in lakhs. The dashboard interprets these values as crores for calculations only, yielding ₹891 lakh revenue and ₹77 lakh profit. The surrounding years support this interpretation, but independent verification against the underlying accounts is unavailable. Data Quality shows both interpretations and the original record. No source values are edited.

The tests check source integrity, monetary conversions, selected filings, growth calculations, issue references and rendering with missing or invalid data.
