import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { format, type Messages } from "../src/messages.ts";
import { fullKey, PROJECTS, splitKey } from "../src/projects.ts";

export const ROOT = `${import.meta.dir}/..`;

const pathOf = (project: string, language: string) => `${ROOT}/${project}/${language}.json`;

export function readRaw(project: string, language: string): string {
	return readFileSync(pathOf(project, language), "utf8").replaceAll("\r\n", "\n");
}

export function readMessages(project: string, language: string): Messages {
	return existsSync(pathOf(project, language)) ? JSON.parse(readRaw(project, language)) : {};
}

export function writeMessages(project: string, language: string, messages: Messages): void {
	writeFileSync(pathOf(project, language), format(messages));
}

/** Texts of all projects in one object, with keys such as "extension/common.close". */
export function readAllMessages(language: string): Messages {
	return Object.fromEntries(
		PROJECTS.flatMap(({ id }) =>
			Object.entries(readMessages(id, language)).map(([key, text]) => [fullKey(id, key), text]),
		),
	);
}

export function writeAllMessages(language: string, messages: Messages): void {
	for (const { id } of PROJECTS) {
		const own = Object.entries(messages)
			.map(([key, text]) => ({ ...splitKey(key), text }))
			.filter(({ project }) => project === id);
		if (own.length) writeMessages(id, language, Object.fromEntries(own.map(({ key, text }) => [key, text])));
	}
}

/** Languages made with the support of AI that nobody who knows them well has read yet. */
export function readAiLanguages(): string[] {
	return JSON.parse(readFileSync(`${ROOT}/ai.json`, "utf8"));
}

export function addAiLanguage(language: string): void {
	const languages = [...new Set([...readAiLanguages(), language])].sort();
	writeFileSync(`${ROOT}/ai.json`, `${JSON.stringify(languages, null, "\t")}\n`);
}

export function translatedLanguages(project: string): string[] {
	return readdirSync(`${ROOT}/${project}`)
		.filter((file) => file.endsWith(".json") && file !== "en.json")
		.map((file) => file.replace(/\.json$/, ""))
		.sort();
}

export function allLanguages(): string[] {
	return [...new Set(PROJECTS.flatMap(({ id }) => translatedLanguages(id)))].sort();
}
