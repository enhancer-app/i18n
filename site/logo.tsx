import logo from "./assets/logo-mark.png";

export function Logo() {
	return (
		<a class="logo" href="#/">
			<img src={logo} width={28} height={28} alt="" />
			<span>Enhancer</span>
			<span class="logo-place">Translations</span>
		</a>
	);
}
