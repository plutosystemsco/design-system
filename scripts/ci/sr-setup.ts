/**
 * 022ai: the VoiceOver job's set-up, `bun run sr:setup` (guidepup's
 * `setup --ci`), retried once for one named error and for nothing else.
 *
 * Run 10's voiceover (chromium, 5) lost its 16 tests when guidepup's
 * "Do not disturb" step failed with "System Events got an error: osascript
 * is not allowed to send keystrokes." (-2700), though the TCC rows guidepup
 * had written for osascript and the runner's agent were present and allowed,
 * and TCC's own log said "Database failed to open". guidepup retries that
 * AppleScript five times, 500 ms apart, inside one attempt. This wrapper
 * runs the whole set-up once more, after the first attempt's output has
 * been printed, so a refusal that has passed by the second attempt costs
 * about 3.5 minutes, not a shard.
 *
 * Any other failure is not retried, and a second refusal fails the step
 * with the second attempt's code. Each attempt's output streams to the log
 * as it comes; a `[sr:setup]` line names the refusal and the outcome. On a
 * retry, `retried=true` goes to `$GITHUB_OUTPUT`, so the TCC step prints
 * the permission rows and TCC's log even when the retry passes.
 *
 *   bun scripts/ci/sr-setup.ts --macos-record
 */
import { appendFileSync } from "node:fs";

/** guidepup's osascript error, whole, as run 10 printed it (READ). */
export const REFUSAL =
  "System Events got an error: osascript is not allowed to send keystrokes.";

/** The first attempt and one retry. */
export const ATTEMPTS = 2;

/** package.json's script, so the set-up is defined in one place. */
export const COMMAND = ["bun", "run", "sr:setup"];

export type Attempt = { code: number; output: string };

/** Whether a failed attempt is the refused keystroke, by guidepup's own words. */
export function refusedKeystrokes(a: Attempt): boolean {
  return a.code !== 0 && a.output.includes(REFUSAL);
}

/**
 * Run the set-up, and once more only if the first attempt was refused its
 * keystrokes. Resolves the last attempt's exit code, and whether it retried.
 */
export async function setUp(
  run: (n: number) => Promise<Attempt>,
  log: (line: string) => void,
): Promise<{ code: number; retried: boolean }> {
  const first = await run(1);
  if (!refusedKeystrokes(first)) return { code: first.code, retried: false };
  log(
    `[sr:setup] attempt 1 of ${ATTEMPTS} exited ${first.code}: "${REFUSAL}" Retrying once; its output is above.`,
  );
  const second = await run(ATTEMPTS);
  log(
    `[sr:setup] attempt ${ATTEMPTS} of ${ATTEMPTS} exited ${second.code}${
      second.code === 0
        ? ""
        : refusedKeystrokes(second)
          ? `: "${REFUSAL}" again`
          : ": another error, above"
    }.`,
  );
  return { code: second.code, retried: true };
}

/**
 * One attempt: its output streamed to the log as it comes, and kept.
 * `command` is for the unit test, which must not set up this machine.
 */
export async function attempt(
  args: string[],
  command: string[] = COMMAND,
): Promise<Attempt> {
  const child = Bun.spawn([...command, ...args], {
    stdout: "pipe",
    stderr: "pipe",
  });
  let output = "";
  const tee = async (
    stream: ReadableStream<Uint8Array>,
    to: NodeJS.WriteStream,
  ) => {
    const decoder = new TextDecoder();
    for await (const chunk of stream) {
      to.write(chunk);
      output += decoder.decode(chunk, { stream: true });
    }
  };
  await Promise.all([
    tee(child.stdout, process.stdout),
    tee(child.stderr, process.stderr),
  ]);
  return { code: await child.exited, output };
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const { code, retried } = await setUp(
    () => attempt(args),
    (line) => console.log(line),
  );
  if (retried && process.env.GITHUB_OUTPUT)
    appendFileSync(process.env.GITHUB_OUTPUT, "retried=true\n");
  process.exit(code);
}
