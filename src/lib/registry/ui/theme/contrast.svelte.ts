/**
 * The contrast store (031 decision 4). `preference` is what the person
 * chose: `more`, `standard`, or `system` (no choice made; the operating
 * system's `prefers-contrast: more` is followed and can change under the
 * page). `resolved` is the contrast in force. The key is `kuiper-contrast`:
 * written on a choice, removed for `system`. `theme-script.svelte` reads the
 * same key before first paint, and the two must agree.
 *
 * High contrast is set on <html> alone: every colour takes its
 * high-contrast pair there, so a subtree cannot take it.
 */
import { MediaQuery } from "svelte/reactivity";

/** The `localStorage` key the store writes and the head script reads. */
export const CONTRAST_KEY = "kuiper-contrast";

/**
 * What the person chose: `more`, `standard`, or `system` to follow the
 * operating system.
 */
export type ContrastPreference = "more" | "standard" | "system";
/** The contrast in force, once `system` is resolved. */
export type ResolvedContrast = "more" | "standard";

const browser = typeof document !== "undefined";

/** The stored choice, else `system`. Storage may be unavailable. */
function read(): ContrastPreference {
  if (!browser) return "system";
  try {
    const stored = localStorage.getItem(CONTRAST_KEY);
    return stored === "more" || stored === "standard" ? stored : "system";
  } catch {
    // No storage: follow the system.
    return "system";
  }
}

class Contrast {
  // Read once, when the module first runs in the browser; `system` on the server.
  #preference: ContrastPreference = $state(read());
  // The server's MediaQuery is a stub whose value is the fallback, so
  // `resolved` is `standard` there and nothing is written.
  #system = new MediaQuery("(prefers-contrast: more)", false);

  constructor() {
    if (!browser) return;
    // Outside a component, so the effect needs a root of its own. It lives
    // for the page.
    $effect.root(() => {
      // The contrast in force, as the head script writes it: always.
      $effect(() => {
        document.documentElement.setAttribute("data-contrast", this.resolved);
      });
      const onStorage = (event: StorageEvent) => {
        if (event.key === null || event.key === CONTRAST_KEY)
          this.#preference = read();
      };
      window.addEventListener("storage", onStorage);
      return () => window.removeEventListener("storage", onStorage);
    });
  }

  /** The person's choice, or `system`. */
  get preference(): ContrastPreference {
    return this.#preference;
  }

  /** The contrast in force: the preference, or the system's while it is `system`. */
  get resolved(): ResolvedContrast {
    if (this.#preference !== "system") return this.#preference;
    return this.#system.current ? "more" : "standard";
  }

  /** Sets the preference and stores it; `system` removes the key. */
  set(preference: ContrastPreference): void {
    this.#preference = preference;
    if (!browser) return;
    try {
      if (preference === "system") localStorage.removeItem(CONTRAST_KEY);
      else localStorage.setItem(CONTRAST_KEY, preference);
    } catch {
      // No storage: the choice holds for this page.
    }
  }

  /** Chooses the opposite of what is in force. */
  toggle(): void {
    this.set(this.resolved === "more" ? "standard" : "more");
  }
}

/**
 * The app's one contrast store: read `preference` and `resolved`, call `set`
 * or `toggle`.
 */
export const contrast = new Contrast();
