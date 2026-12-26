import { useState } from "preact/hooks";
import type { Index } from "./app.tsx";
import { loadDrafts, unsentKeys } from "./drafts.ts";
import { directionOf, englishName, nativeName } from "./entries.ts";
import { Logo } from "./logo.tsx";

export type LanguageProgress = { code: string; translated: number; ai: boolean };

const COMMON_LANGUAGES =
	"af az be bg bn bs ca cs cy da de el es et eu fa fi fil fr ga gl he hi hr hu hy id is it ja ka kk ko lt lv mk ms nb nl pt ro ru sk sl sq sr sv sw ta th tr uk ur uz vi zh".split(
		" ",
	);

function LanguageRow({ code, translated, ai, total }: LanguageProgress & { total: number }) {
	const left = total - translated;
	const unsent = unsentKeys(loadDrafts(code)).length;
	return (
		<li>
			<a class="language" href={`#/${code}`}>
				<span class="language-name" lang={code} dir={directionOf(code)}>
					{nativeName(code)}
				</span>
				<span class="language-english">
					{englishName(code)}
					{ai && ", done with the support of AI"}
				</span>
				<span class="language-state">
					{unsent > 0 && <span class="language-unsent">{unsent} not sent</span>}
					{left > 0 ? `${left} to translate` : "Complete"}
				</span>
				{left > 0 && translated > 0 && (
					<span class="language-bar" aria-hidden="true">
						<span style={{ transform: `scaleX(${translated / total})` }} />
					</span>
				)}
			</a>
		</li>
	);
}

export function Home({ index }: { index: Index }) {
	const [added, setAdded] = useState("");
	const existing = new Set(index.languages.map(({ code }) => code));
	const started = COMMON_LANGUAGES.filter((code) => !existing.has(code) && unsentKeys(loadDrafts(code)).length > 0);
	const available = COMMON_LANGUAGES.filter((code) => !existing.has(code) && !started.includes(code))
		.map((code) => ({ code, name: englishName(code), native: nativeName(code) }))
		.sort((a, b) => a.name.localeCompare(b.name));

	return (
		<main class="home">
			<Logo />
			<h1>
				Help translate <em>Enhancer</em>
			</h1>
			<p class="home-lead">
				Pick a language, then fix a text or translate a missing one. You don't need to know how to code. We read every
				change before it goes live.
			</p>
			<ul class="languages">
				{index.languages.map((language) => (
					<LanguageRow key={language.code} {...language} total={index.total} />
				))}
				{started.map((code) => (
					<LanguageRow key={code} code={code} translated={0} ai={false} total={index.total} />
				))}
			</ul>
			<form
				class="add-language"
				onSubmit={(event) => {
					event.preventDefault();
					if (added) location.hash = `#/${added}`;
				}}
			>
				<label for="new-language">Your language is not here?</label>
				<div class="add-language-row">
					<select id="new-language" value={added} onChange={(event) => setAdded(event.currentTarget.value)}>
						<option value="">Choose a language</option>
						{available.map(({ code, name, native }) => (
							<option key={code} value={code}>
								{name === native ? name : `${name} (${native})`}
							</option>
						))}
					</select>
					<button type="submit" class="button" disabled={!added}>
						Start
					</button>
				</div>
				<p>You can start with a few texts. The rest stays in English.</p>
			</form>
		</main>
	);
}
