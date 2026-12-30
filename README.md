# Scheme Finder

Use Node.js 24 and Google Chrome. Start from the project directory.

    npm ci
    npm start

Open http://127.0.0.1:4173 in a browser. The ZIP also includes the compiled React bundle, so node server.cjs works without npm installation. Stop with Ctrl+C. Opening index.html directly will not start the SQLite API.

Run npm test for Playwright tests in headless Chrome with desktop and phone viewports. The test server uses port 4187.

App.jsx contains the React components. The local Node server reads listings from directory.db using node:sqlite. Saved schemes use browser local storage. No external database or API key is required.

The header's "How this project works" button opens a bilingual explanation and a locally generated overview video. The video is stored as how-it-works.webm and served by server.cjs. Run node create-video.cjs to regenerate it with Google Chrome.

Edit catalog.json and run python build.py with Python 3.10+ to refresh SQLite. Reload the browser. Each entry needs a unique id and name, an official HTTPS url, keywords, area (any, rural, urban), credit flag and category (1 business, 2 women’s groups, 3 farming, 4 water, 5 housing, 6 education, 7 disability). Each language array contains title, programme name, benefit type, description and next step. Update test expectations if the catalogue changes.

The 16 entries are a starting directory. Filters do not determine eligibility. There is no live government feed.

