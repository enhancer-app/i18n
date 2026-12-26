import logo from "./assets/logo-mark.svg";

export function Logo() {
	return (
		<a class="logo" href="#/">
			<img src={logo} width={26} height={26} alt="" />
			<span>Enhancer</span>
			<span class="logo-place">Translations</span>
		</a>
	);
}
