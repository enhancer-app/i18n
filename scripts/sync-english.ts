import { baseKey, expectedKeys, findProblems, type Messages, sortMessages } from "../src/messages.ts";
import { PROJECTS } from "../src/projects.ts";
import { readMessages, translatedLanguages, writeMessages } from "./files.ts";

for (const { id, source } of PROJECTS) {
	if (!source) continue;
	const response = await fetch(source);
	if (!response.ok) throw new Error(`${source} returned ${response.status}`);
	const english = (await response.json()) as Messages;
	if (!Object.keys(english).length) throw new Error(`${source} has no texts`);
	writeMessages(id, "en", english);

	for (const language of translatedLanguages(id)) {
		const messages = sortMessages(readMessages(id, language), expectedKeys(english, language), false);
		const broken = new Set(findProblems(language, messages, english).map(({ key }) => baseKey(key)));
		const working = Object.entries(messages).filter(([key]) => !broken.has(key) && !broken.has(baseKey(key)));
		writeMessages(id, language, Object.fromEntries(working));
	}
}
