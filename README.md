# Enhancer translations

Translations of [Enhancer](https://enhancer.at), the browser extension for Twitch and Kick.

| Folder | Used in |
|:--|:--|
| [`extension/`](extension) | [enhancer-app/enhancer](https://github.com/enhancer-app/enhancer) |

Every language is one JSON file, named with its [language code](https://en.wikipedia.org/wiki/List_of_ISO_639_language_codes):
`pl.json` for Polish, `ar.json` for Arabic.

## Improve a translation

Edit the file on GitHub, for example [`extension/pl.json`](extension/pl.json), and open a pull request.

Do not edit `en.json`. It is a copy of the English texts from the extension code and is updated every night.
To fix an English text, open a pull request in [enhancer-app/enhancer](https://github.com/enhancer-app/enhancer).

## Rules

- Change only the text on the right. Keep the key on the left as it is.
- Keep every `{placeholder}` and every tag such as `<a>...</a>`. You can move them within the sentence.
- To leave a text in English, remove its key. Do not leave it empty.
- Translate the meaning, not every word. Keep the text about as long as the English one: many of them are buttons
  and labels.
- Keep product names: Enhancer, Twitch, Kick, 7TV, BetterTTV, FrankerFaceZ, NipahTV.

### Plurals

Keys ending in `_one`, `_other` and so on are forms of one text. English has two of them, other languages may have more.
For example, Polish uses `_one`, `_few`, `_many` and `_other`. Add every form your language uses. The check lists the
missing ones.

## Add a language

1. Copy `extension/en.json` to a file with the code of your language and translate it. Texts you leave out show in
   English, so you can start with a part.
2. Open a pull request here.
3. The language must also be added in the extension code. We can do it for you, or see
   [Translations](https://github.com/enhancer-app/enhancer/blob/master/docs/development.md#translations) in the
   development guide.

## Check your changes

Every pull request is checked automatically. To run the check yourself, install [Bun](https://bun.sh) and run:

```sh
bun scripts/check.ts        # list errors and missing texts
bun scripts/check.ts --fix  # fix the order of keys and the formatting
```

## License

[MIT](LICENSE)
