import { useEffect, useMemo, useState } from "preact/hooks";
import { compareTokens, type Messages, splitTokens } from "../src/messages.ts";
import { PROJECTS } from "../src/projects.ts";
import { type Drafts, loadDrafts, reviewDrafts, saveDrafts, unsentKeys } from "./drafts.ts";
import { buildSections, directionOf, englishName, type Entry, entriesOf, isTranslated, nativeName } from "./entries.ts";
import { Logo } from "./logo.tsx";
import { SendDialog } from "./send.tsx";

type Filter = "all" | "missing" | "mine";
type Props = { language: string; english: Messages; current: Messages; ai: boolean };

function EnglishText({ text }: { text: string }) {
	return (
		<p class="english">
			{splitTokens(text).map((part, index) =>
				part.token ? (
					<span key={index} class="token">
						{part.text}
					</span>
				) : (
					part.text
				),
			)}
		</p>
	);
}

function focusNext(field: HTMLTextAreaElement) {
	const fields = [...document.querySelectorAll<HTMLTextAreaElement>(".entry textarea")];
	fields[fields.indexOf(field) + 1]?.focus();
}

type FieldProps = {
	name: string;
	example: string | undefined;
	language: string;
	label: string;
	english: Messages;
	saved: string | undefined;
	draft: Drafts[string] | undefined;
	onChange: (key: string, text: string | null) => void;
};

function TranslationField({ name, example, language, label, english, saved, draft, onChange }: FieldProps) {
	const text = draft?.text ?? saved ?? "";
	const { missing, extra } = compareTokens(name, text, english);
	const isEmpty = !text.trim();
	const id = `field-${name}`;
	return (
		<div class="field" data-changed={draft && !draft.sent ? "" : undefined}>
			{example && (
				<label class="field-example" for={id}>
					For {example}
				</label>
			)}
			<textarea
				id={id}
				lang={language}
				dir={directionOf(language)}
				rows={1}
				spellcheck
				placeholder="Not translated yet"
				aria-label={example ? undefined : label}
				aria-describedby={`${id}-state`}
				value={text}
				onInput={(event) => onChange(name, event.currentTarget.value)}
				onKeyDown={(event) => {
					if (event.key !== "Enter" || event.isComposing) return;
					event.preventDefault();
					focusNext(event.currentTarget);
				}}
			/>
			<div id={`${id}-state`} class="field-state">
				{!isEmpty && missing.length > 0 && (
					<p class="field-problem">
						Missing:
						{missing.map((token, index) => (
							<button
								key={index}
								type="button"
								class="token"
								onClick={() => {
									onChange(name, `${text.trimEnd()} ${token}`);
									document.getElementById(id)?.focus();
								}}
							>
								{token}
							</button>
						))}
					</p>
				)}
				{!isEmpty && extra.length > 0 && <p class="field-problem">Remove {extra.join(" ")}</p>}
				{draft && isEmpty && <p class="field-problem">The text is empty.</p>}
				{draft && (
					<p class="field-note">
						{draft.sent ? "Sent. We will check it soon." : "Changed."}
						{!draft.sent && saved !== undefined && (
							<>
								{" "}
								Before:{" "}
								<bdi lang={language} class="field-before">
									{saved}
								</bdi>
							</>
						)}
						<button type="button" class="link" onClick={() => onChange(name, null)}>
							Undo
						</button>
					</p>
				)}
			</div>
		</div>
	);
}

export function Editor({ language, english, current, ai }: Props) {
	const sections = useMemo(() => buildSections(english, language), [english, language]);
	const entries = useMemo(() => entriesOf(sections), [sections]);
	const [drafts, setDrafts] = useState<Drafts>(() => loadDrafts(language, current));
	const [sectionId, setSectionId] = useState(sections[0]!.id);
	const [filter, setFilter] = useState<Filter>("all");
	const [query, setQuery] = useState("");
	const [sending, setSending] = useState(false);

	useEffect(() => saveDrafts(language, drafts), [language, drafts]);
	useEffect(() => {
		document.title = `${englishName(language)}: Enhancer Translations`;
		return () => {
			document.title = "Enhancer Translations";
		};
	}, [language]);

	const change = (key: string, text: string | null) =>
		setDrafts((previous) => {
			const { [key]: _removed, ...rest } = previous;
			return text === null || text === (current[key] ?? "") ? rest : { ...rest, [key]: { text } };
		});

	const isLeft = (entry: Entry) => entry.fields.some(({ key }) => !(key in current) && !drafts[key]?.text.trim());
	const isHalfDone = (entry: Entry) =>
		entry.fields.length > 1 && isLeft(entry) && entry.fields.some(({ key }) => drafts[key]?.text.trim());
	const isMine = (entry: Entry) => entry.fields.some(({ key }) => drafts[key]);
	const left = entries.filter(isLeft).length;
	const mine = entries.filter(isMine).length;
	const { ready, broken } = reviewDrafts(entries, drafts, current, english);
	const unsent = unsentKeys(drafts).length;

	const words = query.trim().toLowerCase();
	const matches = (entry: Entry) => {
		if (filter === "missing" && isTranslated(entry, current)) return false;
		if (filter === "mine" && !isMine(entry)) return false;
		if (!words) return true;
		const texts = entry.fields.map(({ key }) => drafts[key]?.text ?? current[key] ?? "");
		return [entry.id, ...entry.english, ...texts].some((text) => text.toLowerCase().includes(words));
	};
	const isWide = filter !== "all" || words !== "";
	const visible = sections
		.filter((section) => isWide || section.id === sectionId)
		.map((section) => ({
			...section,
			groups: section.groups
				.map((group) => ({ ...group, entries: group.entries.filter(matches) }))
				.filter((group) => group.entries.length > 0),
		}))
		.filter((section) => section.groups.length > 0);

	const openSection = (id: string) => {
		setSectionId(id);
		setFilter("all");
		setQuery("");
		scrollTo(0, 0);
	};

	const projects = PROJECTS.map((project) => ({
		...project,
		sections: sections
			.filter((section) => section.project === project.id)
			.map((section) => ({
				...section,
				left: entriesOf([section]).filter(isLeft).length,
			})),
	})).filter((project) => project.sections.length);

	const filters: [Filter, string, number][] = [
		["all", "All", entries.length],
		["missing", "To translate", left],
		["mine", "Mine", mine],
	];

	return (
		<div class="editor">
			<header class="bar">
				<Logo />
				<div class="bar-end">
					<span class="bar-saved" aria-live="polite">
						{unsent > 0 ? "Saved in this browser" : ""}
					</span>
					<button type="button" class="button button-primary" disabled={!unsent} onClick={() => setSending(true)}>
						{unsent > 0 ? `Send ${unsent === 1 ? "1 text" : `${unsent} texts`}` : "Send"}
					</button>
				</div>
			</header>

			<div class="columns">
				<nav class="sections" aria-label="Parts of Enhancer">
					<a class="back" href="#/">
						All languages
					</a>
					<select
						class="section-picker"
						aria-label="Choose a section"
						value=""
						onChange={(event) => {
							openSection(event.currentTarget.value);
							event.currentTarget.value = "";
						}}
					>
						<option value="" disabled>
							Go to section
						</option>
						{projects.map((project) => (
							<optgroup key={project.id} label={project.title}>
								{project.sections.map((section) => (
									<option key={section.id} value={section.id}>
										{section.title}
										{section.left ? ` (${section.left})` : ""}
									</option>
								))}
							</optgroup>
						))}
					</select>
					{projects.map((project) => (
						<div key={project.id} class="project" role="group" aria-labelledby={`project-${project.id}`}>
							<h2 id={`project-${project.id}`}>{project.title}</h2>
							{project.sections.map((section) => (
								<button
									key={section.id}
									type="button"
									aria-current={!isWide && section.id === sectionId ? "true" : undefined}
									onClick={() => openSection(section.id)}
								>
									{section.title}
									{section.left > 0 && <span class="count">{section.left}</span>}
								</button>
							))}
						</div>
					))}
				</nav>

				<main class="texts">
					<div class="texts-head">
						<h1>
							<span lang={language} dir={directionOf(language)}>
								{nativeName(language)}
							</span>
							<span class="texts-english">{englishName(language)}</span>
						</h1>
						<p>
							{ai && "AI helped translate these texts. Please check the wording. "}
							Keep placeholders like <span class="token">{"{platform}"}</span> where they fit in your translation.
						</p>
					</div>

					<div class="tools">
						<input
							type="search"
							placeholder={`Search in English or ${englishName(language)}`}
							aria-label="Search texts"
							value={query}
							onInput={(event) => {
								setQuery(event.currentTarget.value);
								scrollTo(0, 0);
							}}
						/>
						<div class="filters" role="group" aria-label="Show">
							{filters.map(([id, label, count]) => (
								<button
									key={id}
									type="button"
									aria-pressed={filter === id}
									onClick={() => {
										setFilter(id);
										scrollTo(0, 0);
									}}
								>
									{label} <span class="count">{count}</span>
								</button>
							))}
						</div>
						{visible.length > 0 && (
							<div class="column-labels" aria-hidden="true">
								<span>English</span>
								<span>{englishName(language)}</span>
							</div>
						)}
					</div>

					{visible.length === 0 && (
						<p class="empty">
							{words
								? "Nothing found. Try other words."
								: filter === "missing"
									? "Everything is translated. Thank you!"
									: "You have not changed anything yet."}
						</p>
					)}
					{visible.map((section) => (
						<section key={section.id} aria-label={section.title}>
							<h2>
								{section.title}
								{projects.length > 1 && (
									<span class="section-project">{projects.find(({ id }) => id === section.project)?.title}</span>
								)}
							</h2>
							{section.groups.map((group) => (
								<div key={group.id} class="group">
									{group.title && <h3>{group.title}</h3>}
									{group.entries.map((entry) => (
										<div key={entry.id} class="entry">
											<div class="source" title={entry.id}>
												{entry.label.toLowerCase() !== entry.english[0]!.toLowerCase() && (
													<span class="source-label">{entry.label}</span>
												)}
												{entry.english.map((text) => (
													<EnglishText key={text} text={text} />
												))}
											</div>
											<div class="fields">
												{entry.fields.map(({ key, example }) => (
													<TranslationField
														key={key}
														name={key}
														example={example}
														language={language}
														label={entry.english[0]!}
														english={english}
														saved={current[key]}
														draft={drafts[key]}
														onChange={change}
													/>
												))}
												{isHalfDone(entry) && <p class="field-problem">Fill in all fields to send this text.</p>}
											</div>
										</div>
									))}
								</div>
							))}
						</section>
					))}
				</main>
			</div>

			{sending && (
				<SendDialog
					language={language}
					ready={ready}
					broken={broken.size}
					onShowBroken={() => {
						setFilter("mine");
						setQuery("");
						setSending(false);
					}}
					onSent={(keys) =>
						setDrafts((previous) => ({
							...previous,
							...Object.fromEntries(keys.map((key) => [key, { text: previous[key]!.text, sent: true }])),
						}))
					}
					onClose={() => setSending(false)}
				/>
			)}
		</div>
	);
}
