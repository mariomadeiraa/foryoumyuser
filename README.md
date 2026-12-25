# For You My User

Static portfolio site for the **For You My User** developer account. Plain HTML and CSS, no framework, no build step, no JavaScript.
Live at https://mariomadeiraa.github.io/foryoumyuser/

## Layout
- `site/` is the published folder (GitHub Pages serves this).
- `tests/` holds the checks run by `npm test`.

## Run the tests
```
npm ci
npm test
```
Checks HTML validity, broken relative links and assets, root-absolute paths (they break under `/foryoumyuser/`), page content, and colour contrast of the design tokens.

To preview, open `site/index.html` in a browser.

## Buy Me a Coffee URL
The button links to https://buymeacoffee.com/foryoumyuser. To change it, edit the `href` of the `[data-bmc]` link under `<!-- CONFIG: Buy Me a Coffee URL` in `site/index.html`.

## Deploy
Pages Source is set to **GitHub Actions** (done). Every push to `main` runs the tests and deploys `site/`.

## Adding a privacy page later
Create `site/<app>/privacy/index.html` (slugs: `scale-story`, `kickstand`, `pawse`) and use `../../assets/...` for assets. The tests pick it up automatically.

## Credits
Headings use Fredoka (SIL Open Font License), self-hosted; see `site/assets/fonts/OFL-Fredoka.txt`.
