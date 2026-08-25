# Trellis

Trellis is a self-contained, local-first personal money tracker inspired by the feature set of the supplied reference product, but implemented with original branding, layout, and code.

## Run locally

From this folder:

```sh
python3 -m http.server 4173
```

Then open `http://127.0.0.1:4173`.

## Included workflows

- Natural-language and manual transaction capture
- Accounts with USD, EUR, GBP, INR, and JPY balances; reporting converts to USD
- Category budgets with flexible targets and dynamic progress
- Activity search plus category, account, and tag filters
- Weekly, monthly, and yearly trends, category split, and spend calendar
- CSV export and complete JSON backup/restore
- Local browser storage, optional dark mode, responsive mobile navigation, and installable PWA metadata

No login or remote database is required. Data lives in the browser's local storage until the user exports it.
