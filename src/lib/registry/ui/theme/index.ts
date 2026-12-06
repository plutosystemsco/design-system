import ContrastToggle from "./contrast-toggle.svelte";
import ThemeScript, { THEME_SCRIPT } from "./theme-script.svelte";
import ThemeToggle from "./theme-toggle.svelte";
import {
  contrast,
  CONTRAST_KEY,
  type ContrastPreference,
  type ResolvedContrast,
} from "./contrast.svelte.js";
import {
  theme,
  THEME_KEY,
  type ResolvedTheme,
  type ThemePreference,
} from "./theme.svelte.js";

export {
  contrast,
  CONTRAST_KEY,
  ContrastToggle,
  theme,
  ThemeScript,
  ThemeToggle,
  THEME_KEY,
  THEME_SCRIPT,
  type ContrastPreference,
  type ResolvedContrast,
  type ResolvedTheme,
  type ThemePreference,
};
