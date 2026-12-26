import {
	baseKey,
	expectedKeys,
	findProblems,
	isLanguageCode,
	type Messages,
	type Problem,
	sortMessages,
} from "./messages.ts";

/** Texts sent from the page. Their keys start with the project, such as "extension/common.close". */
export type Submission = { language: string; texts: Messages; ai: boolean };
export type Change = { key: string; before: string | undefined; after: string };
export type Applied = { messages: Messages; changes: Change[]; rejected: Problem[] };

// The page fills in this field of the issue form, and its author can still correct it there.
const AI_FIELD = /^### .*\bAI\b.*\s+yes\b/im;
const MAX_TEXTS = 5000;
const MAX_TEXT_LENGTH = 2000;

export function writeSubmission({ language, texts, ai }: Submission): string {
	return JSON.stringify({ language, texts, ...(ai && { ai }) }, null, 1);
}

/** Reads a submission from the body of a GitHub issue. Anyone can open an issue, so nothing in it is trusted. */
export function readSubmission(body: string): Submission {
	let data: unknown;
	try {
		data = JSON.parse(body.slice(body.indexOf("{"), body.lastIndexOf("}") + 1));
	} catch {
		throw new Error("The texts are cut off or were changed after copying.");
	}
	const { language, texts, ai } = (data ?? {}) as Partial<Record<keyof Submission, unknown>>;
	if (typeof language !== "string" || !isLanguageCode(language) || language === "en")
		throw new Error("The language is not known.");
	if (typeof texts !== "object" || texts === null || Array.isArray(texts)) throw new Error("There are no texts.");

	const entries = Object.entries(texts);
	if (!entries.length) throw new Error("There are no texts.");
	if (entries.length > MAX_TEXTS) throw new Error("There are too many texts.");
	const clean: [string, string][] = entries.map(([key, text]) => {
		if (typeof text !== "string" || text.length > MAX_TEXT_LENGTH) throw new Error("One of the texts is not valid.");
		return [key, text.replace(/[\n\r\t]+/g, " ").trim()];
	});
	return { language, texts: Object.fromEntries(clean), ai: ai === true || AI_FIELD.test(body) };
}

/** Adds the submitted texts to the current ones and leaves out those that would break something. */
export function applySubmission(current: Messages, english: Messages, { language, texts }: Omit<Submission, "ai">): Applied {
	const order = expectedKeys(english, language);
	const known = new Set(order);
	const rejected: Problem[] = Object.keys(texts)
		.filter((key) => !known.has(key))
		.map((key) => ({ key, message: "is not used in Enhancer anymore" }));
	const accepted = new Map(Object.entries(texts).filter(([key]) => known.has(key)));

	for (const problem of findProblems(language, { ...current, ...Object.fromEntries(accepted) }, english)) {
		const affected = [...accepted.keys()].filter((key) => key === problem.key || baseKey(key) === problem.key);
		if (!affected.length) continue;
		rejected.push(problem);
		for (const key of affected) accepted.delete(key);
	}

	const changes = order
		.filter((key) => accepted.has(key) && accepted.get(key) !== current[key])
		.map((key) => ({ key, before: current[key], after: accepted.get(key)! }));
	return {
		messages: sortMessages({ ...current, ...Object.fromEntries(accepted) }, order),
		changes,
		rejected,
	};
}
