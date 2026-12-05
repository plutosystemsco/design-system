/**
 * 022ai: the VoiceOver job's set-up retries once, and only for the refused
 * keystroke. `setUp` is driven with scripted attempts; the step itself is
 * checked in `workflow.test.ts`.
 */
import { describe, expect, test } from "bun:test";
import {
  ATTEMPTS,
  attempt,
  COMMAND,
  REFUSAL,
  refusedKeystrokes,
  setUp,
  type Attempt,
} from "../../scripts/ci/sr-setup.ts";

/** Run 10's voiceover (chromium, 5), as guidepup printed it (READ). */
const RUN_10 = `[!] Error: Failed to enable "Do not disturb" mode

Unable to complete environment setup

Cause: Error: Command failed: /usr/bin/osascript
1353:1395: execution error: System Events got an error: osascript is not allowed to send keystrokes.

For script:
  -- Open Control Center drop down
 (-2700)
`;

function scripted(attempts: Attempt[]) {
  const runs: number[] = [];
  const lines: string[] = [];
  const run = async (n: number) => {
    runs.push(n);
    const a = attempts.shift();
    if (!a) throw new Error(`attempt ${n} was not scripted`);
    return a;
  };
  return { run, runs, lines, log: (l: string) => lines.push(l) };
}

describe("022ai: the refused keystroke, matched exactly", () => {
  test("run 10's failure is the refusal", () => {
    expect(refusedKeystrokes({ code: 1, output: RUN_10 })).toBe(true);
  });

  test("the phrase is guidepup's osascript error, whole", () => {
    expect(REFUSAL).toBe(
      "System Events got an error: osascript is not allowed to send keystrokes.",
    );
  });

  test("a pass is never a refusal, whatever it printed", () => {
    expect(refusedKeystrokes({ code: 0, output: RUN_10 })).toBe(false);
  });

  test("another failure is not the refusal", () => {
    for (const output of [
      `[!] Error: Failed to enable "Do not disturb" mode\nCause: Error: Command failed: /usr/bin/osascript\nexecution error: System Events got an error: Can’t get window 1 of process "Control Center". (-1719)`,
      "[!] Error: Unable to complete environment setup: requires manual user interaction",
      "osascript is not allowed assistive access. (-1719)",
      "System Events got an error: osascript is not allowed to send keystroke",
      "",
    ])
      expect(refusedKeystrokes({ code: 1, output })).toBe(false);
  });
});

describe("022ai: one retry, with its evidence", () => {
  test("a set-up that passes runs once, and says nothing", async () => {
    const s = scripted([{ code: 0, output: "Environment setup complete" }]);
    expect(await setUp(s.run, s.log)).toEqual({ code: 0, retried: false });
    expect(s.runs).toEqual([1]);
    expect(s.lines).toEqual([]);
  });

  test("the refusal, then a pass: two attempts, the step passes, and the first is named", async () => {
    const s = scripted([
      { code: 1, output: RUN_10 },
      { code: 0, output: "Environment setup complete" },
    ]);
    expect(await setUp(s.run, s.log)).toEqual({ code: 0, retried: true });
    expect(s.runs).toEqual([1, 2]);
    expect(s.lines[0]).toContain("attempt 1 of 2 exited 1");
    expect(s.lines[0]).toContain(REFUSAL);
    expect(s.lines[0]).toContain("its output is above");
    expect(s.lines.at(-1)).toContain("attempt 2 of 2 exited 0");
  });

  test("the refusal twice: two attempts only, and the step fails with the second's code", async () => {
    const s = scripted([
      { code: 1, output: RUN_10 },
      { code: 3, output: RUN_10 },
    ]);
    expect(await setUp(s.run, s.log)).toEqual({ code: 3, retried: true });
    expect(s.runs).toEqual([1, 2]);
    expect(s.lines.at(-1)).toContain("attempt 2 of 2 exited 3");
    expect(s.lines.at(-1)).toContain(REFUSAL);
  });

  test("any other failure is not retried: one attempt, its code, nothing said", async () => {
    const s = scripted([{ code: 1, output: "[!] Error: something else" }]);
    expect(await setUp(s.run, s.log)).toEqual({ code: 1, retried: false });
    expect(s.runs).toEqual([1]);
    expect(s.lines).toEqual([]);
  });

  test("the refusal, then another failure: the step fails with the second's code", async () => {
    const s = scripted([
      { code: 1, output: RUN_10 },
      { code: 1, output: "[!] Error: something else" },
    ]);
    expect(await setUp(s.run, s.log)).toEqual({ code: 1, retried: true });
    expect(s.runs).toEqual([1, 2]);
  });

  test("an attempt keeps both streams' output and the exit code", async () => {
    const a = await attempt(
      ["x"],
      [
        process.execPath,
        "-e",
        `console.log("arg " + process.argv.at(-1)); console.error(${JSON.stringify(REFUSAL)}); process.exit(1)`,
      ],
    );
    expect(a.code).toBe(1);
    expect(a.output).toContain("arg x");
    expect(refusedKeystrokes(a)).toBe(true);
  });

  test("the bound is two attempts, each package.json's sr:setup", () => {
    expect(ATTEMPTS).toBe(2);
    expect(COMMAND).toEqual(["bun", "run", "sr:setup"]);
  });
});
