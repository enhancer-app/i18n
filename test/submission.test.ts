import { expect, test } from "bun:test";
import { expectedKeys, findProblems, isLanguageCode, type Messages } from "../src/messages.ts";
import { applySubmission, readSubmission, writeSubmission } from "../src/submission.ts";

const english: Messages = {
	"common.close": "Close",
	"link.open": "Open <b>{site}</b> now",
	"days_one": "{count} day",
	"days_other": "{count} days",
};

const issueBody = (json: string) => `### Texts\n\n\`\`\`json\n${json}\n\`\`\``;
const apply = (current: Messages, texts: Messages) =>
	applySubmission(current, english, { language: "pl", texts });

test("texts survive the way through a GitHub issue", () => {
	const submission = { ai: false, language: "ar", texts: { "common.close": 'إغلاق "{x}" ``` | }' } };
	expect(readSubmission(issueBody(writeSubmission(submission)))).toEqual(submission);
});

test("knows when AI was used, from the form or from a file", () => {
	const submission = { ai: false, language: "pl", texts: { "common.close": "Zamknij" } };
	const field = "\n\n### Was this translation done with the support of AI?\n\n";
	const body = issueBody(writeSubmission(submission));
	expect(readSubmission(`${body}${field}Yes`).ai).toBe(true);
	expect(readSubmission(`${body}${field}No`).ai).toBe(false);
	expect(readSubmission(writeSubmission({ ...submission, ai: true })).ai).toBe(true);
});

test("refuses anything that is not a submission", () => {
	const valid = { ai: false, language: "pl", texts: { "common.close": "Zamknij" } };
	for (const broken of [
		{ ...valid, language: "../../x" },
		{ ...valid, language: "en" },
		{ ...valid, texts: {} },
		{ ...valid, texts: ["a"] },
		{ ...valid, texts: { "common.close": 1 } },
		{ ...valid, texts: { "common.close": "a".repeat(5000) } },
	])
		expect(() => readSubmission(issueBody(JSON.stringify(broken)))).toThrow();
	expect(() => readSubmission("Hello")).toThrow();
	expect(() => readSubmission(issueBody(writeSubmission(valid).slice(0, -5)))).toThrow();
});

test("keeps good texts and leaves out the ones that would break the extension", () => {
	const { messages, changes, rejected } = apply(
		{ "common.close": "Zamknij", "link.open": "Otwórz <b>{site}</b>" },
		{
			"common.close": "Zamknij okno",
			"link.open": "Otwórz stronę",
			"days_one": "dzień",
			"gone": "x",
			"__proto__": "x",
		},
	);
	expect(messages).toEqual({ "common.close": "Zamknij okno", "link.open": "Otwórz <b>{site}</b>" });
	expect(changes).toEqual([{ key: "common.close", before: "Zamknij", after: "Zamknij okno" }]);
	expect(rejected.map(({ key }) => key).sort()).toEqual(["days", "gone", "link.open"]);
});

test("accepts a full set of plural forms, also without the number", () => {
	const texts = { "days_one": "dzień", "days_few": "{count} dni", "days_many": "{count} dni", "days_other": "{count} dnia" };
	expect(apply({}, texts).messages).toEqual(texts);
	expect(findProblems("pl", { ...texts, "days_few": "{liczba} dni" }, english)).toHaveLength(1);
});

test("asks for the plural forms of the language", () => {
	expect(expectedKeys(english, "ja").filter((key) => key.startsWith("days"))).toEqual(["days_other"]);
	expect(expectedKeys(english, "ar").filter((key) => key.startsWith("days"))).toHaveLength(6);
	expect(isLanguageCode("de")).toBe(true);
	expect(isLanguageCode("xx")).toBe(false);
});
