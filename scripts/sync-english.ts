import { expectedKeys, type Messages, readMessages, sortMessages, translatedLanguages, writeMessages } from "./translations.ts";

const SOURCES: Record<string, string> = {
	extension: "https://raw.githubusercontent.com/enhancer-app/enhancer/master/src/shared/i18n/en.json",
};

for (const [project, url] of Object.entries(SOURCES)) {
	const response = await fetch(url);
	if (!response.ok) throw new Error(`${url} returned ${response.status}`);
	const english = (await response.json()) as Messages;
	if (!Object.keys(english).length) throw new Error(`${url} has no texts`);
	writeMessages(project, "en", english);

	for (const language of translatedLanguages(project)) {
		const messages = readMessages(project, language);
		writeMessages(project, language, sortMessages(messages, expectedKeys(english, language), false));
	}
}
