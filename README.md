# FiscalOS

Reads Brazilian tax files (SPED and NF-e) in the browser and shows accountants where PIS/COFINS was calculated over ICMS, a tax that Brazil's Supreme Court removed from that base (Theme 69).

The interface and the fiscal terms in the code are in Brazilian Portuguese, because that is how the law and the file formats name them.

![ICMS exclusion report](docs/icms.jpg)

## The problem

Finding this credit by hand means opening monthly text files with thousands of lines and cross-checking two different tax returns. FiscalOS does it in the browser, without uploading the files.

## Features

- **ICMS exclusion:** reads the ICMS return (EFD ICMS/IPI), selects sales, adds up the ICMS by month, branch and operation code, and estimates the PIS and COFINS over it. Exports CSV, Excel and PDF.
- **PIS/COFINS audit:** reads the EFD-Contribuições return, compares revenue with the calculation base and checks whether ICMS explains the difference.
- **SPED and NF-e import:** summaries of ICMS returns and XML invoices.
- **Clients:** registration, documents and processing history.

![PIS/COFINS audit](docs/efd.jpg)

Two modules, *Recuperação Tributária* and *Levantamento Fiscal*, are interface prototypes. They show made-up values, say so on the screen and in the exports, and are not in the menu.

## Stack

React 19, TypeScript, Vite 8, Tailwind CSS 4, ExcelJS, Vitest. Python 3.10+ for the optional API and the command-line audit.

## Architecture

```text
src/utils              Parsers and report builders, with no React code
src/pages, components  Interface
src/services           Browser storage and the optional API client
backend                Optional API that shares ICMS totals between computers (standard library + SQLite)
efd_contrib_audit      The PIS/COFINS audit as a command-line program
```

Large files are read in blocks, returning control to the browser between them, so the page stays responsive.

### How the audit reads the file

Revenue and base come from records `M210` (PIS) and `M610` (COFINS). Files for periods from January 2019 have 16 fields and an adjusted base in field 07; older ones have 13 fields and the base in field 04. Both are supported, and base adjustments (`M215`/`M615`) are checked for the ICMS exclusion.

## Run it

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

Sign in with any e-mail and password: accounts are a local demonstration. There is a demo client, and [a synthetic EFD-Contribuições file](efd_contrib_audit/examples/efd_exemplo.txt) to try the audit.

To share ICMS totals through the API, run `npm run api:icms-db` and set `VITE_ICMS_DB_API_URL=http://localhost:8787` in `.env`. The API is meant for a private network.

| API variable | Default |
| --- | --- |
| `ICMS_DB_HOST` | `0.0.0.0` |
| `ICMS_DB_PORT` | `8787` |
| `ICMS_DB_PATH` | `backend/data/icms_audit.db` |

## Tests

```bash
npm run lint
npm test
npm run test:py
```

## Limitations

- Clients, documents and history stay in the browser's local storage, which holds about 5 MB. Export the reports you need to keep.
- PIS and COFINS appear as separate lines in the audit, so its totals add both.
- Results are estimates that support an accountant's review. They are not tax advice.

## Roadmap

- Real accounts and server-side storage
- Reading documents in the two prototype modules
