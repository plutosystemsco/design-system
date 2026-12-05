/**
 * 031a test 3 (decision 2): `sunken` differs from every neutral ground. In
 * each scheme it is at least ΔE 2.5 (CIEDE2000) from every ground an item
 * may paint as a surface, and darker than the page. The floor is a
 * regression guard, not a proof of visibility: a later token change cannot
 * bring the index's stage onto a ground an example paints.
 */
import { describe, expect, test } from "bun:test";
import { relativeLuminance } from "../../scripts/contrast.ts";
import {
  readTokens,
  resolveColor,
  THEMES,
  type Theme,
} from "../../scripts/tokens.ts";

const tokens = readTokens();
const FLOOR = 2.5;

/**
 * The neutral grounds (031a, Terms): paper or graphite, raised, and wash,
 * by the roles an item paints with. The code ground is the code slot
 * `background`, which reads `syntax-ground`.
 */
const NEUTRAL = [
  "background",
  "sidebar",
  "card",
  "popover",
  "secondary",
  "raised",
  "muted",
  "accent",
  "sidebar-accent",
  tokens.code.background,
];

const hex = (theme: Theme, role: string) =>
  resolveColor(tokens, theme, role).slice(0, 7);

describe.each([...THEMES])("031a test 3: the %s sunken ground", (theme) => {
  test.each(NEUTRAL)(
    `is at least ΔE ${FLOOR} from %s (a regression guard)`,
    async (ground) => {
      const { deltaE2000 } = await import("../../scripts/contrast.ts");
      const sunken = hex(theme, "sunken");
      const d = deltaE2000(sunken, hex(theme, ground));
      expect(
        d,
        `sunken ${sunken} and ${ground} ${hex(theme, ground)} in ${theme} are ΔE ${d.toFixed(2)} apart. ` +
          `The floor of ${FLOOR} is a regression guard (031a decision 2): the index's stage must not come onto a ground an example paints.`,
      ).toBeGreaterThanOrEqual(FLOOR);
    },
  );

  test("is darker than the page", () => {
    expect(relativeLuminance(hex(theme, "sunken"))).toBeLessThan(
      relativeLuminance(hex(theme, "background")),
    );
  });
});
