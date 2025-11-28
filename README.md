# Google Dork Engine

Lightweight OSINT-focused interface that lets you compose and launch advanced Google search queries (aka “dorks”) without memorizing every operator.

## Features

- **Query builder**: combine keywords with `site:`, `filetype:`, `intitle:`, `inurl:`, `intext:` and exclusion terms.
- **Intent presets**: load common patterns for open indexes, public docs, credentials, webcams, database dumps, and exposed code.
- **Pre-built dorks**: tap curated examples and copy them instantly.
- **History tracking**: the last 10 queries persist locally; export them to a text file.
- **Query chips**: get a quick visual of all operators currently applied.
- **Google launch**: open the generated query in a new tab, complete with region and time filters.

## Running Locally

This is a static client—no build step required. Open `index.html` in a browser or serve the folder through any static server.

```bash
npx serve google-dork-engine
```

## Notes

- All logic runs in-browser; no queries are logged remotely.
- Respect the Terms of Service for Google Search and any sites you access.
- Advanced operators can surface sensitive data—use responsibly and legally.

