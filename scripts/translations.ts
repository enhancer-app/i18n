import { readdirSync, readFileSync, writeFileSync } from "node:fs";

export type Messages = Record<string, string>;

const ROOT = `${import.meta.dir}/..`;
const PLURAL_FORMS = ["zero", "one", "two", "few", "many", "other"] as const;
const PLURAL_SUFFIX = new RegExp(`_(${PLURAL_FORMS.join("|")})$`);

// Invisible direction marks, kept as \u codes in the files so that translators can see them.
const INVISIBLE = /[\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;

export const PROJECTS = ["extension"];

export function readMessages(project: string, language: string): Messages {
	return JSON.parse(readFileSync(`${ROOT}/${project}/${language}.json`, "utf8"));
}

export function readRaw(project: string, language: string): string {
	return readFileSync(`${ROOT}/${project}/${language}.json`, "utf8").replaceAll("\r\n", "\n");
}

export function format(messages: Messages): string {
	const json = JSON.stringify(messages, null, "\t");
	return `${json.replace(INVISIBLE, (mark) => `\\u${mark.charCodeAt(0).toString(16).padStart(4, "0")}`)}\n`;
}

export function writeMessages(project: string, language: string, messages: Messages): void {
	writeFileSync(`${ROOT}/${project}/${language}.json`, format(messages));
}

export function translatedLanguages(project: string): string[] {
	return readdirSync(`${ROOT}/${project}`)
		.filter((file) => file.endsWith(".json") && file !== "en.json")
		.map((file) => file.replace(/\.json$/, ""))
		.sort();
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

/** Every key a full translation has, in the order of en.json, with the plural forms of the language. */
export function expectedKeys(english: Messages, language: string): string[] {
	const used = new Intl.PluralRules(language).resolvedOptions().pluralCategories;
	const forms = PLURAL_FORMS.filter((form) => used.includes(form));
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
	return Object.fromEntries([...known, ...unknown].map((key) => [key, messages[key]]));
}
