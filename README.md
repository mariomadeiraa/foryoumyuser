# For You My User

Static portfolio site for the **For You My User** developer account. Plain HTML and CSS, no framework, no build step, no JavaScript.
Live at https://mariomadeiraa.github.io/foryoumyuser/

## Layout
- `site/` is the published folder (GitHub Pages serves this).
- `tests/` holds the checks run by `npm test`.
- `docs/adr/` records architecture decisions.

## Run the tests
```
npm ci
npm test
```
Checks HTML validity, broken relative links and assets, root-absolute paths (they break under `/foryoumyuser/`), page content, and colour contrast of the design tokens.

To preview, open `site/index.html` in a browser.

## Swap in the Buy Me a Coffee URL
In `site/index.html`, find `<!-- CONFIG: Buy Me a Coffee URL`. Replace the `<span data-bmc>` with the `<a>` shown in that comment, set your handle, change the text to "Buy me a coffee" and delete the caption.

## Deploy (one-time setup)
In the GitHub repo go to Settings, Pages, and set Source to **GitHub Actions**. After that every push to `main` runs the tests and deploys `site/`.

## Adding a privacy page later
Create `site/<app>/privacy/index.html` (slugs: `scale-story`, `kickstand`, `pawse`) and use `../../assets/...` for assets. The tests pick it up automatically.

## Credits
Headings use Fredoka (SIL Open Font License), self-hosted; see `site/assets/fonts/OFL-Fredoka.txt`.
