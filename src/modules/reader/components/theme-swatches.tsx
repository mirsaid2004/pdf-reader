import { READER_THEMES, THEME_STYLES, type ReaderTheme } from "../lib/themes";

type ThemeSwatchesProps = {
  theme: ReaderTheme;
  onThemeChange: (theme: ReaderTheme) => void;
};

/** One round swatch per page theme (a radio group). */
export function ThemeSwatches({ theme, onThemeChange }: ThemeSwatchesProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Page theme"
      className="ml-1 flex items-center gap-1 px-1"
    >
      {READER_THEMES.map((name) => (
        <button
          key={name}
          type="button"
          role="radio"
          aria-checked={theme === name}
          aria-label={`${THEME_STYLES[name].label} theme`}
          title={`${THEME_STYLES[name].label} theme`}
          onClick={() => onThemeChange(name)}
          style={{ background: THEME_STYLES[name].swatch }}
          className={`size-5 rounded-full border border-foreground/30 ${
            theme === name
              ? "ring-2 ring-foreground ring-offset-1 ring-offset-background"
              : ""
          }`}
        />
      ))}
    </div>
  );
}
