export type Messages = Record<string, string>;
export type Problem = { key: string; message: string };

const PLURAL_FORMS = ["zero", "one", "two", "few", "many", "other"] as const;
const PLURAL_SUFFIX = new RegExp(`_(${PLURAL_FORMS.join("|")})$`);
const TOKEN = /\{\w+\}|<\/?\w+>/g;
// Invisible direction marks, kept as \u codes in the files so that translators can see them.
const INVISIBLE = /[\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;

export function isLanguageCode(code: string): boolean {
	return /^[a-z]{2,3}$/.test(code) && Intl.PluralRules.supportedLocalesOf(code).length > 0;
}

export function format(messages: Messages): string {
	const json = JSON.stringify(messages, null, "\t");
	return `${json.replace(INVISIBLE, (mark) => `\\u${mark.charCodeAt(0).toString(16).padStart(4, "0")}`)}\n`;
}

export function baseKey(key: string): string {
	return key.replace(PLURAL_SUFFIX, "");
}

export function pluralKeys(english: Messages): Set<string> {
	return new Set(
		Object.keys(english)
			.filter((key) => key.endsWith("_other"))
			.map(baseKey),
	);
}

export function pluralFormsOf(language: string): string[] {
	const used: string[] = new Intl.PluralRules(language).resolvedOptions().pluralCategories;
	return PLURAL_FORMS.filter((form) => used.includes(form));
}

/** Every key a full translation has, in the order of en.json, with the plural forms of the language. */
export function expectedKeys(english: Messages, language: string): string[] {
	const forms = pluralFormsOf(language);
	const plurals = pluralKeys(english);
	const keys = Object.keys(english).flatMap((key) =>
		plurals.has(baseKey(key)) ? forms.map((form) => `${baseKey(key)}_${form}`) : [key],
	);
	return [...new Set(keys)];
}

/** Puts the keys in the order of en.json. Unknown keys go last, or are left out. */
export function sortMessages(messages: Messages, order: string[], keepUnknown = true): Messages {
	const known = order.filter((key) => key in messages);
	const unknown = keepUnknown ? Object.keys(messages).filter((key) => !order.includes(key)) : [];
	return Object.fromEntries([...known, ...unknown].map((key) => [key, messages[key]!]));
}

export function splitTokens(text: string): { text: string; token: boolean }[] {
	const parts: { text: string; token: boolean }[] = [];
	let position = 0;
	for (const match of text.matchAll(TOKEN)) {
		if (match.index > position) parts.push({ text: text.slice(position, match.index), token: false });
		parts.push({ text: match[0], token: true });
		position = match.index + match[0].length;
	}
	if (position < text.length) parts.push({ text: text.slice(position), token: false });
	return parts;
}

function tokensOf(text: string): string[] {
	return [...text.matchAll(TOKEN)].map((match) => match[0]);
}

function without(tokens: string[], removed: string[]): string[] {
	const left = [...removed];
	return tokens.filter((token) => {
		const index = left.indexOf(token);
		if (index === -1) return true;
		left.splice(index, 1);
		return false;
	});
}

/** Placeholders that a translation lost or invented. Plural forms may leave them out, as in "one day". */
export function compareTokens(key: string, text: string, english: Messages): { missing: string[]; extra: string[] } {
	const plural = english[`${baseKey(key)}_other`];
	const expected = tokensOf(plural ?? english[key] ?? "");
	const actual = tokensOf(text);
	if (plural === undefined) return { missing: without(expected, actual), extra: without(actual, expected) };
	return { missing: [], extra: actual.filter((token) => !expected.includes(token)) };
}

export function findProblems(language: string, messages: Messages, english: Messages): Problem[] {
	const problems: Problem[] = [];
	const expected = expectedKeys(english, language);

	for (const [key, text] of Object.entries(messages)) {
		if (!expected.includes(key)) {
			problems.push({ key, message: "is not in en.json, or this language does not use this plural form" });
			continue;
		}
		if (typeof text !== "string" || !text.trim()) {
			problems.push({ key, message: "is empty. Remove the key to show the English text" });
			continue;
		}
		const { missing, extra } = compareTokens(key, text, english);
		if (missing.length) problems.push({ key, message: `lost ${missing.join(" ")}` });
		if (extra.length) problems.push({ key, message: `has ${extra.join(" ")}, which the English text does not have` });
	}

	for (const plural of pluralKeys(english)) {
		const forms = expected.filter((key) => baseKey(key) === plural);
		const missing = forms.filter((key) => !(key in messages));
		if (missing.length && missing.length < forms.length)
			problems.push({ key: plural, message: `needs all plural forms. Missing: ${missing.join(", ")}` });
	}
	return problems;
}
