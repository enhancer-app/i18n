export type Project = {
	/** Name of the folder with the language files. */
	id: string;
	title: string;
	/** Public address of the English texts. Without it, en.json has to be updated in another way. */
	source?: string;
	/** What to do in the code when a language is new. */
	newLanguageGuide?: string;
	/** Names for the first and second part of the keys, when the ones made from the key are not clear. */
	sections?: Record<string, string>;
	groups?: Record<string, string>;
};

export const PROJECTS: Project[] = [
	{
		id: "extension",
		title: "Extension",
		source: "https://raw.githubusercontent.com/enhancer-app/enhancer/master/src/shared/i18n/en.json",
		newLanguageGuide: "https://github.com/enhancer-app/enhancer/blob/master/docs/development.md#translations",
		sections: {
			common: "Common buttons",
			settings: "Settings",
			panel: "Settings window",
			follows: "Followed channels",
			account: "Enhancer Account",
			welcome: "Welcome tour",
			stream: "Stream and chat",
		},
		groups: {
			"settings.category": "Menu",
			"settings.section": "Headings",
			"account.error": "Login errors",
			"welcome.scene": "Pictures in the tour",
		},
	},
	{
		id: "landing-page",
		title: "Landing page",
		sections: {
			meta: "Page title and description",
			nav: "Navigation",
			hero: "Introduction",
			stats: "Enhancer in numbers",
			account: "For streamers",
			faq: "Frequently asked questions",
		},
		groups: {
			"hero.install": "Install buttons",
			"features.art": "Stream and chat examples",
			"principles.free": "Free features",
			"principles.open": "Open source",
			"principles.privacy": "Privacy",
		},
	},
];

/** Different projects can use the same key, so outside of their files keys start with the project. */
export function fullKey(project: string, key: string): string {
	return `${project}/${key}`;
}

export function splitKey(key: string): { project: string; key: string } {
	const slash = key.indexOf("/");
	return { project: key.slice(0, slash), key: key.slice(slash + 1) };
}
