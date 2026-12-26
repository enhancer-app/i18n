import { render } from "preact";
import { useEffect, useState } from "preact/hooks";
import { isLanguageCode, type Messages } from "../src/messages.ts";
import { Editor } from "./editor.tsx";
import { Home, type LanguageProgress } from "./home.tsx";

export type Index = { total: number; languages: LanguageProgress[] };

async function load<T>(path: string): Promise<T> {
	const response = await fetch(path, { cache: "no-cache" });
	if (!response.ok) throw new Error(`${path} returned ${response.status}`);
	return response.json();
}

function languageFromAddress(): string | null {
	const code = location.hash.replace(/^#\/?/, "").split("/")[0] ?? "";
	return isLanguageCode(code) && code !== "en" ? code : null;
}

function App() {
	const [language, setLanguage] = useState(languageFromAddress);
	const [index, setIndex] = useState<Index | null>(null);
	const [english, setEnglish] = useState<Messages | null>(null);
	const [current, setCurrent] = useState<{ language: string; messages: Messages } | null>(null);
	const [failed, setFailed] = useState(false);

	useEffect(() => {
		const update = () => setLanguage(languageFromAddress());
		addEventListener("hashchange", update);
		Promise.all([load<Index>("data/languages.json"), load<Messages>("data/en.json")])
			.then(([nextIndex, nextEnglish]) => {
				setIndex(nextIndex);
				setEnglish(nextEnglish);
			})
			.catch(() => setFailed(true));
		return () => removeEventListener("hashchange", update);
	}, []);

	useEffect(() => {
		scrollTo(0, 0);
		if (!language || !index) return;
		let active = true;
		const exists = index.languages.some(({ code }) => code === language);
		(exists ? load<Messages>(`data/${language}.json`) : Promise.resolve({}))
			.then((messages) => active && setCurrent({ language, messages }))
			.catch(() => active && setFailed(true));
		return () => {
			active = false;
		};
	}, [language, index]);

	if (failed)
		return (
			<main class="notice" role="alert">
				<h1>The texts did not load</h1>
				<p>Check your connection and try again. Texts you wrote are still saved in this browser.</p>
				<button type="button" class="button" onClick={() => location.reload()}>
					Try again
				</button>
			</main>
		);
	if (!index || !english) return <main class="notice" aria-busy="true" />;
	if (!language) return <Home index={index} />;
	if (current?.language !== language) return <main class="notice" aria-busy="true" />;
	const ai = index.languages.some((other) => other.code === language && other.ai);
	return <Editor key={language} language={language} english={english} current={current.messages} ai={ai} />;
}

render(<App />, document.getElementById("app")!);
