import { appendFileSync, writeFileSync } from "node:fs";
import type { Messages, Problem } from "../src/messages.ts";
import { PROJECTS, splitKey } from "../src/projects.ts";
import { applySubmission, type Change, readSubmission, type Submission } from "../src/submission.ts";
import { addAiLanguage, readAllMessages, writeAllMessages } from "./files.ts";

const MAX_ROWS = 100;
const PAGE = "https://enhancer-app.github.io/i18n/";
const temp = process.env.RUNNER_TEMP ?? ".";

/** Shows text from an issue as plain text: no Markdown, HTML, links or mentions. */
function plain(text: string): string {
	return text.replace(/[^\p{L}\p{N}\p{M} ,?!'"%()+-]/gu, (char) => `&#${char.codePointAt(0)};`);
}

function countOf(value: number): string {
	return value === 1 ? "1 text" : `${value} texts`;
}

function finish(changed: boolean, comment: string): never {
	writeFileSync(`${temp}/comment.md`, comment);
	if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
	process.exit(0);
}

function rejectedList(rejected: Problem[]): string {
	if (!rejected.length) return "";
	const rows = rejected.slice(0, MAX_ROWS).map(({ key, message }) => `- ${plain(key)} ${plain(message)}`);
	return `\n\nLeft out:\n\n${rows.join("\n")}`;
}

function changeTable(changes: Change[], english: Messages): string {
	const rows = changes
		.slice(0, MAX_ROWS)
		.map(({ key, before, after }) => `| ${[english[key] ?? key, before ?? "", after].map(plain).join(" | ")} |`);
	const rest = changes.length - rows.length;
	const more = rest > 0 ? `\n\nThe other ${countOf(rest)} are in the changed files.` : "";
	return `| English | Before | After |\n| :-- | :-- | :-- |\n${rows.join("\n")}${more}`;
}

function read(): Submission {
	try {
		return readSubmission(process.env.ISSUE_BODY ?? "");
	} catch (error) {
		return finish(
			false,
			`We could not read this translation. ${(error as Error).message}\n\nPlease send it again from the [translation page](${PAGE}). Your texts are still saved there.`,
		);
	}
}

const submission = read();
const { language } = submission;
const english = readAllMessages("en");
const current = readAllMessages(language);
const { messages, changes, rejected } = applySubmission(current, english, submission);
if (!changes.length) finish(false, `There is nothing new in this translation.${rejectedList(rejected)}`);

writeAllMessages(language, messages);

const name = new Intl.DisplayNames(["en"], { type: "language" }).of(language) ?? language;
const projectsIn = (texts: Messages) => new Set(Object.keys(texts).map((key) => splitKey(key).project));
const before = projectsIn(current);
if (submission.ai && !before.size) addAiLanguage(language);
const changed = PROJECTS.filter(({ id }) => changes.some(({ key }) => splitKey(key).project === id));
const notes = changed
	.filter(({ id, newLanguageGuide }) => !before.has(id) && newLanguageGuide)
	.map(({ title, newLanguageGuide }) => `\n\n**New language in ${title}.** After merging, [add it in the code](${newLanguageGuide}) too.`);

writeFileSync(
	`${temp}/title.txt`,
	before.size ? `fix: improve ${name} translation` : `feat: add ${name} translation`,
);
writeFileSync(
	`${temp}/pull-request.md`,
	`Closes #${process.env.ISSUE_NUMBER}\n\n${name}: ${countOf(changes.length)} in ${changed.map(({ title }) => title).join(", ")}, sent from the [translation page](${PAGE}).${notes.join("")}\n\n- [${submission.ai ? "x" : " "}] This translation was done with the support of AI\n\n${changeTable(changes, english)}${rejectedList(rejected)}`,
);
finish(
	true,
	`Thank you! We got ${countOf(changes.length)} in ${name}. We will read them in PULL_REQUEST and then add them to Enhancer.${rejectedList(rejected)}`,
);
