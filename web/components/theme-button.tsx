import { Icon } from "./icon";

function switchTheme() {
  const { dataset } = document.documentElement;
  dataset.theme = localStorage.theme = dataset.theme === "dark" ? "light" : "dark";
}

export function ThemeButton({ className }: { className: string }) {
  return (
    <button className={className} onClick={switchTheme} aria-label="Switch between light and dark">
      <Icon name="moon" className="size-5 dark:hidden" />
      <Icon name="sun" className="hidden size-5 dark:block" />
    </button>
  );
}
