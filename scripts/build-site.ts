import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { buildSections, entriesOf, isTranslated } from "../site/entries.ts";
import { allLanguages, readAiLanguages, readAllMessages, ROOT } from "./files.ts";

const DIST = `${ROOT}/dist`;

rmSync(DIST, { recursive: true, force: true });
await Bun.build({
	entrypoints: [`${ROOT}/site/index.html`],
	outdir: DIST,
	minify: true,
	throw: true,
});

mkdirSync(`${DIST}/data`, { recursive: true });
const english = readAllMessages("en");
writeFileSync(`${DIST}/data/en.json`, JSON.stringify(english));

const aiLanguages = readAiLanguages();
const languages = allLanguages().map((code) => {
	const messages = readAllMessages(code);
	writeFileSync(`${DIST}/data/${code}.json`, JSON.stringify(messages));
	const entries = entriesOf(buildSections(english, code));
	const translated = entries.filter((entry) => isTranslated(entry, messages)).length;
	return { code, translated, ai: aiLanguages.includes(code) };
});
const total = entriesOf(buildSections(english, "en")).length;
writeFileSync(`${DIST}/data/languages.json`, JSON.stringify({ total, languages }));
console.log(`Built the page: ${total} texts, ${languages.map(({ code }) => code).join(", ")}`);

if (process.argv.includes("--serve")) {
	const server = Bun.serve({
		port: 4173,
		fetch(request) {
			const path = new URL(request.url).pathname.replace(/\/$/, "/index.html");
			return new Response(Bun.file(`${DIST}${path}`));
		},
		error: () => new Response("Not found", { status: 404 }),
	});
	console.log(`Open ${server.url}`);
}
