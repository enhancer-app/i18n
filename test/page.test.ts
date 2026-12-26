import { expect, test } from "bun:test";
import { readAllMessages } from "../scripts/files.ts";
import { baseKey, expectedKeys } from "../src/messages.ts";
import { readSubmission } from "../src/submission.ts";
import { preparePackage, reviewDrafts } from "../site/drafts.ts";
import { buildSections, entriesOf, pluralExamples } from "../site/entries.ts";

const english = readAllMessages("en");

test("the page shows every text of every language", () => {
	for (const language of ["pl", "ar", "ja"]) {
		const keys = entriesOf(buildSections(english, language)).flatMap(({ fields }) => fields.map(({ key }) => key));
		expect(keys.sort()).toEqual(expectedKeys(english, language).sort());
	}
});

test("explains plural forms with numbers", () => {
	expect(pluralExamples("pl")).toEqual({ one: "1", few: "2, 3, 4…", many: "0, 5, 6…", other: "1.5" });
});

test("a few texts travel in the address, a whole language has to be pasted", () => {
	const few = preparePackage("pl", "Polish", { "extension/common.close": "Zamknij" }, false);
	expect(few.needsPaste).toBe(false);
	expect(readSubmission(new URL(few.address).searchParams.get("texts")!).texts).toEqual({
		"extension/common.close": "Zamknij",
	});

	const all = preparePackage("ar", "Arabic", readAllMessages("ar"), false);
	expect(all.needsPaste).toBe(true);
	expect(all.address.length).toBeLessThan(200);
	expect(all.content.length).toBeLessThan(65_000);
	expect(all.rest).toBe(0);
});

test("texts over the GitHub limit are split between plural groups", () => {
	const long = Object.fromEntries(expectedKeys(english, "ar").map((key) => [key, "a".repeat(150)]));
	const { content, texts, rest } = preparePackage("ar", "Arabic", long, true);
	expect(content.length).toBeLessThan(65_000);
	expect(rest).toBe(Object.keys(long).length - Object.keys(texts).length);
	expect(rest).toBeGreaterThan(0);
	const sent = new Set(Object.keys(texts).map(baseKey));
	expect(Object.keys(long).filter((key) => !(key in texts) && sent.has(baseKey(key)))).toEqual([]);
});

test("broken and half finished texts are not sent", () => {
	const entries = entriesOf(buildSections(english, "de"));
	const plural = entries.find(({ fields }) => fields.length > 1)!;
	const withToken = entries.find(({ fields, english: [text] }) => fields.length === 1 && text!.includes("{platform}"))!;
	const drafts = {
		"extension/common.close": { text: " Schließen " },
		"extension/common.save": { text: "Speichern", sent: true },
		[plural.fields[0]!.key]: { text: "eins" },
		[withToken.id]: { text: "ohne" },
	};
	const { ready, broken } = reviewDrafts(entries, drafts, {}, english);
	expect(ready).toEqual({ "extension/common.close": "Schließen" });
	expect([...broken].sort()).toEqual([plural.id, withToken.id].sort());
});
