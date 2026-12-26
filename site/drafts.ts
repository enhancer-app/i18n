import { baseKey, compareTokens, type Messages } from "../src/messages.ts";
import { writeSubmission } from "../src/submission.ts";
import type { Entry } from "./entries.ts";

export type Draft = { text: string; sent?: boolean };
export type Drafts = Record<string, Draft>;

const REPOSITORY = "https://github.com/enhancer-app/i18n";
// Without a login, GitHub encodes the address again and loses it when the result is over about 6,500 characters.
const MAX_LOGIN_ADDRESS_LENGTH = 5500;
// The limit of a GitHub issue is 65,536 characters.
const MAX_ISSUE_LENGTH = 60_000;

const storageKey = (language: string) => `drafts:${language}`;

export function loadDrafts(language: string, current?: Messages): Drafts {
	try {
		const drafts = JSON.parse(localStorage.getItem(storageKey(language)) ?? "{}") as Drafts;
		return Object.fromEntries(Object.entries(drafts).filter(([key, { text }]) => text.trim() !== current?.[key]));
	} catch {
		return {};
	}
}

export function saveDrafts(language: string, drafts: Drafts): void {
	if (Object.keys(drafts).length) localStorage.setItem(storageKey(language), JSON.stringify(drafts));
	else localStorage.removeItem(storageKey(language));
}

export function unsentKeys(drafts: Drafts): string[] {
	return Object.keys(drafts).filter((key) => !drafts[key]!.sent);
}

/** Splits unsent texts into the ones that can be sent and the entries that need a fix first. */
export function reviewDrafts(entries: Entry[], drafts: Drafts, current: Messages, english: Messages) {
	const ready: Messages = {};
	const broken = new Set<string>();
	for (const entry of entries) {
		const changed = entry.fields.filter(({ key }) => drafts[key] && !drafts[key].sent);
		if (!changed.length) continue;
		const complete = entry.fields.every(({ key }) => (drafts[key]?.text ?? current[key] ?? "").trim());
		const valid = changed.every(({ key }) => {
			const { missing, extra } = compareTokens(key, drafts[key]!.text, english);
			return !missing.length && !extra.length;
		});
		if (complete && valid) for (const { key } of changed) ready[key] = drafts[key]!.text.trim();
		else broken.add(entry.id);
	}
	return { ready, broken };
}

export type Package = { texts: Messages; content: string; address: string; needsPaste: boolean; rest: number };

/** Prepares the GitHub form. Long translations do not fit in the address, so they have to be pasted. */
export function preparePackage(language: string, name: string, ready: Messages, ai: boolean): Package {
	const texts: Messages = {};
	let length = 200;
	let full = false;
	for (const [key, text] of Object.entries(ready)) {
		length += JSON.stringify(key).length + JSON.stringify(text).length + 6;
		const startsPlural = !Object.keys(texts).some((other) => baseKey(other) === baseKey(key));
		full ||= length > MAX_ISSUE_LENGTH && startsPlural;
		if (!full) texts[key] = text;
	}
	const form = `${REPOSITORY}/issues/new?template=translation.yml&title=${encodeURIComponent(`${name} translation`)}&ai=${ai ? "Yes" : "No"}`;
	const filled = `${form}&texts=${encodeURIComponent(JSON.stringify({ language, texts }))}`;
	const needsPaste = encodeURIComponent(filled).length > MAX_LOGIN_ADDRESS_LENGTH;
	return {
		texts,
		content: writeSubmission({ language, texts, ai }),
		address: needsPaste ? form : filled,
		needsPaste,
		rest: Object.keys(ready).length - Object.keys(texts).length,
	};
}
