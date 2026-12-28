# Offline v91 regression
The test uses synthetic PDF and question data and a fake account; all Supabase requests are intercepted. No production user data is written.

Install Playwright and @sparticuz/chromium@158.0.1 in a local test environment, and PyMuPDF + Pillow for fixture generation.
Run:
```sh
python tests/create-offline-large-fixture.py tests/fixtures
python -m http.server 8766 --bind 127.0.0.1
# in another terminal:
UROEXPERT_TEST_FIXTURES=tests/fixtures node tests/offline-v91-regression.cjs
```

Checks: deduplicate source paths, interrupted ranged transfer checkpoint, resume after closing browser, fallback for full-response gateways, local PDF reader/page navigation after closing the browser and disabling network, 15,925 questions/78,976 choices in IndexedDB, account isolation.
The local PDF.js dependency and worker are pinned to 4.10.38 and licensed under Apache-2.0 (see pdfjs-LICENSE.txt). It is also used by the preexisting PDF crop workflow.
