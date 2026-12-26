import { expectedKeys, findProblems, format, isLanguageCode, sortMessages } from "../src/messages.ts";
import { PROJECTS } from "../src/projects.ts";
import { readMessages, readRaw, translatedLanguages, writeMessages } from "./files.ts";

const fix = process.argv.includes("--fix");
let failed = false;

for (const { id: project } of PROJECTS) {
	const english = readMessages(project, "en");
	for (const language of translatedLanguages(project)) {
		const file = `${project}/${language}.json`;
		if (!isLanguageCode(language)) {
			console.error(`${file}: "${language}" is not a known language code`);
			failed = true;
			continue;
		}
		const messages = readMessages(project, language);
		const expected = expectedKeys(english, language);
		const sorted = sortMessages(messages, expected);
		const problems = findProblems(language, messages, english).map(({ key, message }) => `${key} ${message}`);

		if (fix) writeMessages(project, language, sorted);
		else if (readRaw(project, language) !== format(sorted))
			problems.push("The order of keys or the formatting differs from en.json. Run: bun scripts/check.ts --fix");

		const missing = expected.filter((key) => !(key in messages));
		console.log(`${file}: ${expected.length - missing.length} of ${expected.length} texts translated`);
		for (const key of missing) console.log(`  not translated: ${key}`);
		for (const problem of problems) console.error(`  ERROR ${problem}`);
		if (problems.length) failed = true;
	}
}

if (failed) process.exit(1);
