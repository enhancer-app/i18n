import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { Messages } from "../src/messages.ts";
import { preparePackage } from "./drafts.ts";
import { englishName } from "./entries.ts";

const DISCORD = "https://sh.enhancer.at/discord";

type Props = {
	language: string;
	ready: Messages;
	broken: number;
	onShowBroken: () => void;
	onSent: (keys: string[]) => void;
	onClose: () => void;
};

const countOf = (value: number) => (value === 1 ? "1 text" : `${value} texts`);

export function SendDialog({ language, ready, broken, onShowBroken, onSent, onClose }: Props) {
	const dialog = useRef<HTMLDialogElement>(null);
	const [step, setStep] = useState<"send" | "confirm" | "done">("send");
	const [copyFailed, setCopyFailed] = useState(false);
	const [ai, setAi] = useState(false);
	// Marking texts as sent empties `ready`, so the first value is kept.
	const [selected] = useState(ready);
	const { texts, content, address, needsPaste, rest } = useMemo(
		() => preparePackage(language, englishName(language), selected, ai),
		[language, selected, ai],
	);
	const count = Object.keys(texts).length;

	useEffect(() => {
		dialog.current?.showModal();
	}, []);

	const open = async () => {
		if (needsPaste) {
			try {
				await navigator.clipboard.writeText(content);
			} catch {
				setCopyFailed(true);
				return;
			}
		}
		window.open(address, "_blank", "noopener");
		setStep("confirm");
	};

	const download = () => {
		const link = document.createElement("a");
		link.href = URL.createObjectURL(new Blob([content], { type: "application/json" }));
		link.download = `enhancer-${language}.json`;
		link.click();
		URL.revokeObjectURL(link.href);
	};

	const problems = broken > 0 && (
		<p class="dialog-warning">
			{broken === 1 ? "1 text has a mistake and stays here." : `${broken} texts have mistakes and stay here.`}{" "}
			<button type="button" class="link" onClick={onShowBroken}>
				Show
			</button>
		</p>
	);

	return (
		<dialog ref={dialog} onClose={onClose} aria-labelledby="send-title">
			{step === "send" && count === 0 && (
				<>
					<h2 id="send-title">Nothing to send yet</h2>
					{problems}
					<div class="dialog-actions">
						<button type="button" class="button" onClick={() => dialog.current?.close()}>
							Close
						</button>
					</div>
				</>
			)}
			{step === "send" && count > 0 && (
				<>
					<h2 id="send-title">
						Send {countOf(count)} in {englishName(language)}
					</h2>
					<ol>
						{needsPaste ? (
							<>
								<li>Press the button. It copies your texts and opens a form on GitHub.</li>
								<li>
									Paste the texts into the large box with <kbd>Ctrl</kbd> <kbd>V</kbd>.
								</li>
								<li>
									Press <strong>Create</strong> at the bottom.
								</li>
							</>
						) : (
							<>
								<li>Press the button. It opens a form on GitHub, already filled in.</li>
								<li>
									Press <strong>Create</strong> at the bottom.
								</li>
							</>
						)}
					</ol>
					<p>You need a free GitHub account. Your translation will be signed with its name.</p>
					<label class="checkbox">
						<input type="checkbox" checked={ai} onChange={(event) => setAi(event.currentTarget.checked)} />
						This translation was done with the support of AI
					</label>
					{rest > 0 && <p>That is a lot of text! The other {countOf(rest)} will go in the next form.</p>}
					{problems}
					{copyFailed && (
						<p class="dialog-warning" role="alert">
							Your browser did not allow copying. Download the file below, open it and copy the text from it.
						</p>
					)}
					<div class="dialog-actions">
						<button type="button" class="button button-primary" autofocus onClick={open}>
							{needsPaste ? "Copy and open GitHub" : "Open GitHub"}
						</button>
						<button type="button" class="button" onClick={() => dialog.current?.close()}>
							Not now
						</button>
					</div>
					<p class="dialog-other">
						No GitHub account?{" "}
						<button type="button" class="link" onClick={download}>
							Download a file
						</button>{" "}
						and send it to us on{" "}
						<a class="link" href={DISCORD} target="_blank" rel="noreferrer">
							Discord
						</a>
						.
					</p>
				</>
			)}
			{step === "confirm" && (
				<>
					<h2 id="send-title">Did you press Create on GitHub?</h2>
					<p>We ask, because this page cannot see it.</p>
					<div class="dialog-actions">
						<button
							type="button"
							class="button button-primary"
							onClick={() => {
								onSent(Object.keys(texts));
								setStep("done");
							}}
						>
							Yes, I sent it
						</button>
						<button type="button" class="button" onClick={() => setStep("send")}>
							No, go back
						</button>
					</div>
				</>
			)}
			{step === "done" && (
				<>
					<h2 id="send-title">Thank you!</h2>
					<p>We will read your texts and add them to Enhancer. GitHub will send you an email when that happens.</p>
					<div class="dialog-actions">
						<button type="button" class="button button-primary" onClick={() => dialog.current?.close()}>
							Keep translating
						</button>
					</div>
				</>
			)}
		</dialog>
	);
}
