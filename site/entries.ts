import { baseKey, type Messages, pluralFormsOf, pluralKeys } from "../src/messages.ts";
import { fullKey, PROJECTS, splitKey } from "../src/projects.ts";

export type Field = { key: string; example?: string };
export type Entry = { id: string; label: string; english: string[]; fields: Field[] };
export type Group = { id: string; title: string; entries: Entry[] };
export type Section = { id: string; project: string; title: string; groups: Group[] };

const RTL = new Set(["ar", "arc", "ckb", "dv", "fa", "he", "ks", "ps", "sd", "ug", "ur", "yi"]);

function humanize(name: string): string {
	const words = name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/\./g, ", ").toLowerCase();
	return words.charAt(0).toUpperCase() + words.slice(1);
}

export function directionOf(language: string): "rtl" | "ltr" {
	return RTL.has(language) ? "rtl" : "ltr";
}

export function englishName(language: string): string {
	return new Intl.DisplayNames(["en"], { type: "language" }).of(language) ?? language;
}

export function nativeName(language: string): string {
	const name = new Intl.DisplayNames([language], { type: "language" }).of(language) ?? language;
	return name.charAt(0).toLocaleUpperCase(language) + name.slice(1);
}

/** Numbers that need each plural form, such as "2, 3, 4…" for the Polish "few". */
export function pluralExamples(language: string): Record<string, string> {
	const rules = new Intl.PluralRules(language);
	const numbers: Record<string, number[]> = {};
	for (const value of [...Array(121).keys(), 1.5, 1_000_000]) {
		const form = rules.select(value);
		numbers[form] = [...(numbers[form] ?? []), value];
	}
	return Object.fromEntries(
		Object.entries(numbers).map(([form, values]) => {
			const whole = values.filter(Number.isInteger);
			const shown = whole.length ? whole : values;
			return [form, `${shown.slice(0, 3).join(", ")}${shown.length > 3 ? "…" : ""}`];
		}),
	);
}

/** Turns keys such as "extension/settings.emoteBar.title" into sections, groups and entries of the page. */
export function buildSections(english: Messages, language: string): Section[] {
	const plurals = pluralKeys(english);
	const forms = pluralFormsOf(language);
	const examples = pluralExamples(language);
	const sections = new Map<string, Map<string, Entry[]>>();

	for (const id of new Set(Object.keys(english).map((key) => (plurals.has(baseKey(key)) ? baseKey(key) : key)))) {
		const { project, key } = splitKey(id);
		const [section = "", group = "", ...rest] = key.split(".");
		const isPlural = plurals.has(id);
		const sectionId = fullKey(project, section);
		const groups = sections.get(sectionId) ?? new Map<string, Entry[]>();
		const entries = groups.get(`${section}.${group}`) ?? [];
		entries.push({
			id,
			label: humanize(rest.join(".") || group),
			english: isPlural
				? [...new Set([english[`${id}_one`], english[`${id}_other`]].filter((text) => text !== undefined))]
				: [english[id]!],
			fields: isPlural ? forms.map((form) => ({ key: `${id}_${form}`, example: examples[form] })) : [{ key: id }],
		});
		groups.set(`${section}.${group}`, entries);
		sections.set(sectionId, groups);
	}

	return [...sections].map(([id, groups]) => {
		const { project, key: section } = splitKey(id);
		const names = PROJECTS.find((other) => other.id === project);
		const named: Group[] = [];
		const single: Entry[] = [];
		for (const [group, entries] of groups) {
			const fallback = humanize(group.split(".")[1] ?? "");
			if (entries.length === 1) single.push({ ...entries[0]!, label: fallback });
			else
				named.push({
					id: fullKey(project, group),
					title: names?.groups?.[group] ?? english[fullKey(project, `${group}.title`)] ?? fallback,
					entries,
				});
		}
		if (single.length) named.push({ id: `${id}.other`, title: named.length ? "Other" : "", entries: single });
		return { id, project, title: names?.sections?.[section] ?? humanize(section), groups: named };
	});
}

export function entriesOf(sections: Section[]): Entry[] {
	return sections.flatMap((section) => section.groups.flatMap((group) => group.entries));
}

export function isTranslated(entry: Entry, messages: Messages): boolean {
	return entry.fields.every(({ key }) => key in messages);
}
