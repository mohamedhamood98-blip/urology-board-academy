# Offline v90 regression

The browser test uses a fake account, synthetic question data, and a synthetic PDF.
All Supabase requests are intercepted; never run it against a real student account.

1. Install Playwright and @sparticuz/chromium@158.0.1 in an isolated local test environment; install PyMuPDF for fixture generation.
2. Run `python tests/create-offline-fixture.py tests/fixtures`.
3. Download the existing pinned PDF.js 3.11.174 test scripts into tests/fixtures:
   `curl -fsSL https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js -o tests/fixtures/pdf.min.js`
   and `curl -fsSL https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js -o tests/fixtures/pdf.worker.min.js`.
4. Serve the checkout at `python -m http.server 8766 --bind 127.0.0.1`.
5. Run `node tests/offline-v90-regression.cjs`.

The database test is rollback-only; execute the complete SQL as a unit, not individual statements.
The sync RPC records the original local answer time (Baghdad date), checks answers server-side, and never replaces existing daily activity.
