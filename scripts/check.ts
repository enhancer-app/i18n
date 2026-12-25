import {
	baseKey,
	expectedKeys,
	format,
	type Messages,
	PROJECTS,
	pluralKeys,
	readMessages,
	readRaw,
	sortMessages,
	translatedLanguages,
	writeMessages,
} from "./translations.ts";

const fix = process.argv.includes("--fix");

function tokensOf(text: string): string[] {
	return [...text.matchAll(/\{\w+\}|<\/?\w+>/g)].map((match) => match[0]).sort();
}

function problemsIn(language: string, messages: Messages, english: Messages): string[] {
	const problems: string[] = [];
	const expected = expectedKeys(english, language);
	const plurals = pluralKeys(english);

	for (const [key, text] of Object.entries(messages)) {
		if (!expected.includes(key)) {
			problems.push(`${key}: this key is not in en.json, or this language does not use this plural form`);
			continue;
		}
		if (typeof text !== "string" || !text.trim()) {
			problems.push(`${key}: the text is empty. Remove the key to show the English text`);
			continue;
		}
		const isPlural = plurals.has(baseKey(key));
		const allowed = tokensOf(isPlural ? english[`${baseKey(key)}_other`] : english[key]);
		const actual = tokensOf(text);
		const matches = isPlural
			? actual.every((token) => allowed.includes(token))
			: actual.join() === allowed.join();
		if (!matches) problems.push(`${key}: expected ${allowed.join(" ") || "no placeholders"}, found ${actual.join(" ") || "none"}`);
	}

	for (const plural of plurals) {
		const forms = expected.filter((key) => baseKey(key) === plural);
		const missing = forms.filter((key) => !(key in messages));
		if (missing.length && missing.length < forms.length) problems.push(`${plural}: missing plural forms ${missing.join(", ")}`);
	}
	return problems;
}

let failed = false;

for (const project of PROJECTS) {
	const english = readMessages(project, "en");
	for (const language of translatedLanguages(project)) {
		const file = `${project}/${language}.json`;
		if (!Intl.PluralRules.supportedLocalesOf(language).length) {
			console.error(`${file}: "${language}" is not a known language code`);
			failed = true;
			continue;
		}
		const messages = readMessages(project, language);
		const expected = expectedKeys(english, language);
		const sorted = sortMessages(messages, expected);
		const problems = problemsIn(language, messages, english);

		if (fix) writeMessages(project, language, sorted);
		else if (readRaw(project, language) !== format(sorted))
			problems.push("the order of keys or the formatting differs from en.json. Run: bun scripts/check.ts --fix");

		const missing = expected.filter((key) => !(key in messages));
		console.log(`${file}: ${expected.length - missing.length} of ${expected.length} texts translated`);
		for (const key of missing) console.log(`  not translated: ${key}`);
		for (const problem of problems) console.error(`  ERROR ${problem}`);
		if (problems.length) failed = true;
	}
}

if (failed) process.exit(1);
