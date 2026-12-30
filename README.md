# Enhancer Translations

**[Open the translation page](https://enhancer-app.github.io/i18n/)** to read, fix or add translations of
[Enhancer](https://enhancer.at), the browser extension for Twitch and Kick. You don't need to know how to code.

1. Pick a language, or add a new one.
2. Write your texts. They are saved in your browser.
3. Press **Send**, then **Create** on GitHub.

We read every change before it goes live on the website or in the extension.

## For developers

- Each project has one file per language, such as [`extension/pl.json`](extension/pl.json). You can also edit it in a pull
  request. Run `bun scripts/check.ts --fix` before you commit.
- `extension/en.json` is a copy. English texts change in
  [enhancer-app/enhancer](https://github.com/enhancer-app/enhancer) and are copied here every night.
- Edit the [landing page](landing-page) texts here, including [English](landing-page/en.json).
  Keep the tags around the words they style, and keep `{release}` where the release name belongs.
  A new language also needs a URL and a language menu entry on the website.
- The [dashboard](dashboard) uses [English](dashboard/en.json) as the source. Keep placeholders
  such as `{name}` unchanged. You can move them to match the word order of your language.
- `ai.json` lists the languages made with the support of AI. Remove a language when somebody who knows it well has
  read the whole translation.
- To add another project, make a folder with its `en.json` and add it to
  [`src/projects.ts`](src/projects.ts). The page, the checks and the workflows pick it up.
- The page is in `site/`. Run `bun install` and `bun run dev` to see it.
- The page opens an issue. The `translation.yml` workflow checks its texts and turns them into a pull request signed by
  their author.
- To add a language to the extension, follow
  [Translations](https://github.com/enhancer-app/enhancer/blob/master/docs/development.md#translations).

## License

[MIT](LICENSE)
