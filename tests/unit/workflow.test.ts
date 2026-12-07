/**
 * 022 test 3, criteria 6 and 7: `matrix.yml` and its bootstrap, parsed with
 * `Bun.YAML` (present in Bun 1.3.14, checked in build step 1) through
 * `scripts/ci/workflow.ts`, the parser the release check also uses.
 */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import {
  jobNames,
  readWorkflow,
  readerPairs,
  type Job,
  type Step,
  type Workflow,
} from "../../scripts/ci/workflow.ts";
import { PROBES } from "../sr/probe.ts";
import { RECORD_MODES } from "../sr/record.ts";

const wf = readWorkflow(".github/workflows/matrix.yml");
const boot = readWorkflow("scripts/ci/bootstrap-matrix.yml");
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const LABELS = ["ubuntu-24.04", "macos-26", "windows-2025"];
const TEST_JOBS = ["browsers", "perf", "voiceover", "nvda"];
/** 022ai: the VoiceOver job's set-up, retried once for the refused keystroke. */
const SETUP = "bun scripts/ci/sr-setup.ts --macos-record";

const steps = (j: Job) => j.steps ?? [];
const runs = (j: Job) =>
  steps(j)
    .map((s) => s.run ?? "")
    .filter(Boolean);
const all = (w: Workflow) => Object.entries(w.jobs);

/**
 * 022av R4: the value of a `${{ … }}` expression made of the operators the
 * workflow's titles and modes use: `inputs.<name>`, string literals,
 * `format()`, `==`, `!=`, `!`, `&&`, `||` and parentheses. GitHub's `&&`
 * and `||` return an operand, as JavaScript's do; a missing input is null.
 * Comparisons here are between lower-case literals, so GitHub's
 * case-insensitive `==` and JavaScript's `===` agree.
 */
function githubExpression(
  text: string,
  inputs: Record<string, unknown>,
): unknown {
  const body = /^\$\{\{([\s\S]*)\}\}$/.exec(text.trim())?.[1];
  if (body === undefined) throw new Error(`not an expression: ${text}`);
  if (/[^\w\s.'(){},!=&|-]/.test(body))
    throw new Error(`an operator this evaluator does not know: ${body}`);
  const js = body.replace(/([!=])=/g, "$1==");
  const format = (f: string, ...a: unknown[]) =>
    f.replace(/\{(\d+)\}/g, (_, i: string) => String(a[Number(i)]));
  const proxy = new Proxy(inputs, { get: (t, k) => t[String(k)] ?? null });
  return new Function("inputs", "format", `return (${js});`)(proxy, format);
}

describe("022 test 3: matrix.yml", () => {
  test("every uses: is a 40-hex SHA with a # v comment", () => {
    const text = readFileSync(".github/workflows/matrix.yml", "utf8");
    const uses = [...text.matchAll(/uses:\s*(\S+)(.*)$/gm)];
    expect(uses.length).toBeGreaterThan(0);
    for (const [, ref, rest] of uses) {
      expect(ref).toMatch(/^[\w.-]+\/[\w.-]+@[0-9a-f]{40}$/);
      expect(rest).toMatch(/^\s+# v\d/);
    }
  });

  test("every install is frozen and runs no dependency's install script", () => {
    // The Linux rehearsal (022 Q9): a grammar's node-gyp build fails where
    // no prebuild fits. No script is needed; the grammars load as WebAssembly.
    const installs = all(wf).flatMap(([, j]) =>
      runs(j).filter((r) => r.startsWith("bun install")),
    );
    expect(installs.length).toBeGreaterThan(0);
    for (const r of installs)
      expect(r).toBe("bun install --frozen-lockfile --ignore-scripts");
  });

  test("checks checks out full history with tags (the review's finding 2)", () => {
    const co = steps(wf.jobs.checks!).find((s) =>
      s.uses?.startsWith("actions/checkout@"),
    )!;
    expect(co.with).toMatchObject({ "fetch-depth": 0, "fetch-tags": true });
  });

  test("on a mutation run, the reader jobs pass MUTATE and the set to the suite (the review's finding 1)", () => {
    for (const job of ["voiceover", "nvda"]) {
      const s = steps(wf.jobs[job]!).find((x) =>
        (x.run ?? "").includes("test:sr"),
      )!;
      expect(s.env?.MUTATE).toBe("${{ inputs.mutate }}");
      expect(s.env?.MUTATION_SET).toBe("${{ inputs.set }}");
      // No continue-on-error: the ledger, not the step, absorbs the
      // expected failures, so an unexpected one still fails the job.
      expect(
        (s as Record<string, unknown>)["continue-on-error"],
      ).toBeUndefined();
    }
  });

  test("every runs-on is one of the three exact labels", () => {
    for (const [, j] of all(wf)) expect(LABELS).toContain(j["runs-on"]);
  });

  test("bun-version equals packageManager's", () => {
    const want = pkg.packageManager.replace(/^bun@/, "");
    const versions = all(wf).flatMap(([, j]) =>
      steps(j)
        .filter((s) => s.uses?.startsWith("oven-sh/setup-bun@"))
        .map((s) => s.with?.["bun-version"]),
    );
    expect(versions.length).toBe(Object.keys(wf.jobs).length);
    for (const v of versions) expect(String(v)).toBe(want);
  });

  test("the triggers: push and pull_request on main and release/**; workflow_dispatch with mutate, set, probe and record", () => {
    expect(wf.on.push.branches).toEqual(["main", "release/**"]);
    expect(wf.on.pull_request.branches).toEqual(["main", "release/**"]);
    const inputs = wf.on.workflow_dispatch.inputs;
    expect(Object.keys(inputs)).toEqual(["mutate", "set", "probe", "record"]);
    expect(inputs.mutate.type).toBe("boolean");
    expect(inputs.mutate.default).toBe(false);
    expect(inputs.set.type).toBe("choice");
    expect(inputs.set.options).toEqual(["main", "double-read"]);
    expect(inputs.set.default).toBe("main");
    // 022ag: the probe sets of tests/sr/probe.ts, none by default.
    expect(inputs.probe.type).toBe("choice");
    expect(inputs.probe.options).toEqual(["none", ...Object.keys(PROBES)]);
    expect(inputs.probe.options).toEqual([
      "none",
      "019f",
      "022ak",
      "022be",
      "pagination-end",
    ]);
    expect(inputs.probe.default).toBe("none");
  });

  test("permissions are exactly contents: read and actions: read", () => {
    expect(wf.permissions).toEqual({ contents: "read", actions: "read" });
  });

  test("the run name marks a mutation run, a probe run (022ag) and a recording-off run (022av R4)", () => {
    expect(wf["run-name"]).toBe(
      "${{ inputs.mutate && format('matrix (mutation {0})', inputs.set) || inputs.probe && inputs.probe != 'none' && format('matrix (probe {0})', inputs.probe) || inputs.record == 'off' && 'matrix (record off)' || 'matrix' }}",
    );
  });

  // 022as's re-check, R4: the title's value, not only its text, for each
  // way a run starts. Only a push run's title is plain `matrix`, the one
  // `qualify.ts` accepts.
  test("022av R4: the run name's value, by event and inputs", () => {
    const title = (inputs: Record<string, unknown>) =>
      githubExpression(wf["run-name"]!, inputs);
    expect(title({})).toBe("matrix");
    expect(title({ record: "auto", probe: "none" })).toBe("matrix");
    expect(title({ record: "failed" })).toBe("matrix");
    expect(title({ record: "all" })).toBe("matrix");
    expect(title({ record: "off", probe: "none" })).toBe("matrix (record off)");
    expect(title({ probe: "019f", record: "auto" })).toBe(
      "matrix (probe 019f)",
    );
    expect(title({ probe: "019f", record: "off" })).toBe("matrix (probe 019f)");
    expect(title({ mutate: true, set: "main", record: "off" })).toBe(
      "matrix (mutation main)",
    );
  });

  test("022av R4: SR_RECORD's value, by event and inputs (022as's re-check table)", () => {
    const step = wf.jobs.voiceover!.steps!.find((s) => s.env?.SR_RECORD)!;
    const mode = (inputs: Record<string, unknown>) =>
      githubExpression(String(step.env!.SR_RECORD), inputs);
    expect(mode({})).toBe("failed");
    expect(mode({ probe: "none", record: "auto" })).toBe("failed");
    expect(mode({ probe: "none", record: "off" })).toBe("off");
    expect(mode({ probe: "none", record: "all" })).toBe("all");
    expect(mode({ probe: "019f", record: "auto" })).toBe("all");
    expect(mode({ probe: "019f", record: "off" })).toBe("off");
    expect(mode({ probe: "019f", record: "failed" })).toBe("failed");
  });

  test("the concurrency group is decision 5's expression, a probe run in its own (022ag); only pull requests cancel", () => {
    const group = String(wf.concurrency!.group).replace(/\s+/g, " ").trim();
    expect(group).toBe(
      "matrix-${{ github.event_name == 'pull_request' && format('pr-{0}', github.ref) || format('{0}-{1}', github.sha, inputs.mutate && format('mutation-{0}', inputs.set) || inputs.probe && inputs.probe != 'none' && format('probe-{0}', inputs.probe) || 'full') }}",
    );
    expect(wf.concurrency!["cancel-in-progress"]).toBe(
      "${{ github.event_name == 'pull_request' }}",
    );
  });

  test("build and checks skip same-repository pull requests; checks skips a mutation run", () => {
    const skip =
      "github.event_name != 'pull_request' || github.event.pull_request.head.repo.fork";
    expect(wf.jobs.build!.if).toContain(skip);
    expect(wf.jobs.checks!.if).toContain(skip);
    expect(wf.jobs.checks!.if).toContain("!inputs.mutate");
    for (const j of ["browsers", "perf"])
      expect(wf.jobs[j]!.if).toContain("!inputs.mutate");
  });

  test("site is site.tar, from build and .svelte-kit/output, with if-no-files-found: error", () => {
    const b = wf.jobs.build!;
    expect(runs(b)).toContain("tar -cf site.tar build .svelte-kit/output");
    const up = steps(b).find((s) =>
      s.uses?.startsWith("actions/upload-artifact@"),
    )!;
    expect(up.with).toMatchObject({
      name: "site",
      path: "site.tar",
      "if-no-files-found": "error",
    });
  });

  test("every test job extracts the site and checks both trees before testing; none builds", () => {
    for (const name of TEST_JOBS) {
      const j = wf.jobs[name]!;
      expect(j.needs).toBe("build");
      const r = runs(j);
      const check = r.findIndex(
        (x) =>
          x.includes("tar -xf site.tar") &&
          x.includes("test -f build/index.html") &&
          x.includes("test -f .svelte-kit/output/server/manifest.js"),
      );
      expect(check).toBeGreaterThanOrEqual(0);
      const testStep = r.findIndex((x) => /playwright test|test:sr/.test(x));
      expect(testStep).toBeGreaterThan(check);
      expect(r.some((x) => x.includes("bun run build"))).toBe(false);
      const env = steps(j).find((s) =>
        /playwright test|test:sr/.test(s.run ?? ""),
      )!.env;
      expect(env?.E2E_PREBUILT).toBe("1");
    }
  });

  test("022i: checks needs build and extracts the site before the smoke test", () => {
    const j = wf.jobs.checks!;
    expect(j.needs).toBe("build");
    const r = runs(j);
    const extract = r.findIndex(
      (x) =>
        x.includes("tar -xf site.tar") &&
        x.includes("test -f build/index.html") &&
        x.includes("test -f .svelte-kit/output/server/manifest.js"),
    );
    const smoke = r.findIndex((x) => x.includes("test:smoke"));
    expect(extract).toBeGreaterThanOrEqual(0);
    expect(smoke).toBeGreaterThan(extract);
    expect(
      steps(j).some(
        (s) =>
          s.uses?.startsWith("actions/download-artifact@") &&
          s.with?.name === "site",
      ),
    ).toBe(true);
    expect(r.some((x) => /bun run build\b/.test(x))).toBe(false);
  });

  test("022i: voiceover fetches ffmpeg-static's binary, checks its hash, then sets up", () => {
    const r = runs(wf.jobs.voiceover!);
    const fetch = r.findIndex(
      (x) => x === "cd node_modules/ffmpeg-static && bun install.js",
    );
    const hash = r.findIndex((x) =>
      /^echo "[0-9a-f]{64}  node_modules\/ffmpeg-static\/ffmpeg" \| shasum -a 256 -c$/.test(
        x,
      ),
    );
    const setup = r.findIndex((x) => x === SETUP);
    expect(fetch).toBeGreaterThanOrEqual(0);
    expect(hash).toBe(fetch + 1);
    expect(setup).toBe(hash + 1);
  });

  test("eight shards per engine; browsers has timeout-minutes: 45", () => {
    const b = wf.jobs.browsers!;
    expect(b.strategy!.matrix.shard).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(b.strategy!.matrix.engine).toEqual([
      "chromium",
      "firefox",
      "webkit",
    ]);
    expect(runs(b).find((r) => r.includes("--shard="))).toContain("/8");
    expect(b["timeout-minutes"]).toBe(45);
  });

  test("no run: step pastes ${{ toJSON( or ${{ inputs.; no step runs bun x or npx", () => {
    for (const [, j] of all(wf))
      for (const r of runs(j)) {
        expect(r).not.toContain("${{ toJSON(");
        expect(r).not.toContain("${{ inputs.");
        expect(r).not.toMatch(/\bbun x\b|\bbunx\b|\bnpx\b/);
      }
  });

  test("each reader job sets its own SR_READER on its test step", () => {
    for (const [job, reader] of [
      ["voiceover", "voiceover"],
      ["nvda", "nvda"],
    ] as const) {
      const s = steps(wf.jobs[job]!).filter((x) =>
        (x.run ?? "").includes("test:sr"),
      );
      expect(s).toHaveLength(1);
      expect(s[0]!.env?.SR_READER).toBe(reader);
    }
    expect(readerPairs(wf)).toEqual([
      { reader: "voiceover", browser: "webkit" },
      { reader: "voiceover", browser: "chromium" },
      { reader: "nvda", browser: "chromium" },
      { reader: "nvda", browser: "firefox" },
    ]);
  });

  test("022l, 022q: VoiceOver runs in five shards and NVDA in three, each with a deadline inside its limit", () => {
    for (const [job, reader, shards] of [
      ["voiceover", "voiceover", 5],
      ["nvda", "nvda", 3],
    ] as const) {
      const j = wf.jobs[job]!;
      expect(Object.keys(j.strategy!.matrix)).toEqual(["browser", "shard"]);
      expect(j.strategy!.matrix.shard).toEqual(
        Array.from({ length: shards }, (_, i) => i + 1),
      );
      expect(j["timeout-minutes"]).toBe(45);
      const test = steps(j).find((x) => (x.run ?? "").includes("test:sr"))!;
      expect(test.run).toContain(`--shard=\${{ matrix.shard }}/${shards}`);
      expect(test.run).toContain("--global-timeout=2400000");
      expect(test.env?.PLAYWRIGHT_BLOB_OUTPUT_NAME).toBe(
        `report-${reader}-\${{ matrix.browser }}-\${{ matrix.shard }}.zip`,
      );
      const upload = steps(j).find((x) =>
        x.uses?.startsWith("actions/upload-artifact@"),
      )!;
      expect(upload.with?.name).toBe(
        `sr-${reader}-\${{ matrix.browser }}-\${{ matrix.shard }}`,
      );
    }
  });

  test("022l: a failed VoiceOver set-up prints the TCC rows and log; NVDA's set-up is unchanged", () => {
    const vo = steps(wf.jobs.voiceover!);
    const setup = vo.findIndex((x) => x.run === SETUP);
    expect(setup).toBeGreaterThanOrEqual(0);
    const tcc = vo[setup + 1]!;
    // 022ai: also after a retried set-up, so the first refusal's TCC state
    // is printed even when the retry passes.
    expect(tcc.if).toBe(
      "${{ failure() || steps.setup.outputs.retried == 'true' }}",
    );
    expect(tcc.run).toContain("TCC.db");
    expect(tcc.run).toContain("kTCCServicePostEvent");
    expect(tcc.run).toContain('subsystem == "com.apple.TCC"');
    expect(runs(wf.jobs.nvda!)).toContain("bun run sr:setup");
    expect(runs(wf.jobs.nvda!).filter((x) => x.includes("sr:setup"))).toEqual([
      "bun run sr:setup",
    ]);
  });

  test("022ai: voiceover's set-up runs the retrying wrapper, named and bounded; NVDA's does not", () => {
    const vo = steps(wf.jobs.voiceover!);
    const setups = vo.filter((x) => /sr:setup|sr-setup/.test(x.run ?? ""));
    expect(setups).toHaveLength(1);
    const s = setups[0]!;
    expect(s.run).toBe(SETUP);
    expect(s.id).toBe("setup");
    // Two attempts: a pass takes 24 to 42 s, a refusal 205 s (runs 9, 10 and
    // the landing run, READ); the step ends both within its bound.
    expect(s["timeout-minutes"]).toBe(10);
    expect(s.if).toBeUndefined();
    expect(runs(wf.jobs.nvda!).some((x) => x.includes("sr-setup.ts"))).toBe(
      false,
    );
    // The wrapper runs package.json's script, so the set-up is defined once.
    expect(pkg.scripts["sr:setup"]).toBe("guidepup setup --ci");
  });

  test("022y: before the tests, voiceover prints the Dock's hot corners, turns all four off, and restarts the Dock", () => {
    const vo = steps(wf.jobs.voiceover!);
    const at = vo.findIndex((x) =>
      (x.run ?? "").includes("defaults read com.apple.dock"),
    );
    expect(at).toBeGreaterThanOrEqual(0);
    const s = vo[at]!;
    expect(s.if).toBeUndefined();
    const lines = s
      .run!.split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    // The change review's finding 4: 1 is the "–" (no action) that
    // System Settings writes; the corners are read again after the restart.
    expect(lines).toEqual([
      "defaults read com.apple.dock | grep wvous || true",
      "defaults write com.apple.dock wvous-tl-corner -int 1",
      "defaults write com.apple.dock wvous-tr-corner -int 1",
      "defaults write com.apple.dock wvous-bl-corner -int 1",
      "defaults write com.apple.dock wvous-br-corner -int 1",
      "killall Dock || true",
      "defaults read com.apple.dock | grep wvous || true",
    ]);
    const test = vo.findIndex((x) => (x.run ?? "").includes("test:sr"));
    expect(at).toBeLessThan(test);
    // Not between the set-up and its failure() step (022l), nor in the
    // fetch, hash, set-up run (022i).
    const setup = vo.findIndex((x) => x.run === SETUP);
    expect(at).toBeGreaterThan(setup + 1);
    expect(runs(wf.jobs.nvda!).some((x) => x.includes("com.apple.dock"))).toBe(
      false,
    );
  });

  test("022l: in CI the screen-reader suite reports to blob and list", () => {
    const text = readFileSync("playwright.sr.config.ts", "utf8");
    expect(text).toContain('reporter: CI ? [["blob"], ["list"]] : "list"');
  });

  test("gate needs every other job and runs if: always()", () => {
    const g = wf.jobs.gate!;
    expect(g.if).toBe("${{ always() }}");
    expect([g.needs].flat().sort()).toEqual(
      Object.keys(wf.jobs)
        .filter((j) => j !== "gate")
        .sort(),
    );
  });

  test("the expanded job names: 5 plain jobs, 24 browsers, 10 voiceover, 6 nvda (022l, 022q)", () => {
    const names = jobNames(wf);
    expect(names).toHaveLength(45);
    expect(names).toContain("browsers (firefox, 3)");
    expect(names).toContain("voiceover (webkit, 1)");
    expect(names).toContain("voiceover (chromium, 5)");
    expect(names).toContain("nvda (firefox, 3)");
    expect(names).not.toContain("nvda (firefox, 4)");
    expect(names.filter((n) => n.startsWith("voiceover ("))).toHaveLength(10);
    expect(names.filter((n) => n.startsWith("nvda ("))).toHaveLength(6);
    expect(names.filter((n) => !n.includes("("))).toEqual([
      "build",
      "checks",
      "perf",
      "report",
      "gate",
    ]);
  });

  test("022q: the six CI fixtures hold the workflow's 45 job names, in its order", () => {
    const names = jobNames(wf);
    for (const f of readdirSync("tests/fixtures/ci").sort()) {
      const fixture = JSON.parse(
        readFileSync(`tests/fixtures/ci/${f}`, "utf8"),
      ) as { total_count?: number; jobs: { name: string }[] };
      expect(fixture.jobs.map((j) => j.name)).toEqual(names);
      if (fixture.total_count !== undefined)
        expect(fixture.total_count).toBe(45);
    }
  });
});

describe("022ag: a probe run", () => {
  const PROBING = "inputs.probe && inputs.probe != 'none'";
  const NOT_PROBING = "(!inputs.probe || inputs.probe == 'none')";

  test("checks, browsers and perf skip a probe run, as they skip a mutation run", () => {
    for (const j of ["checks", "browsers", "perf"]) {
      expect(wf.jobs[j]!.if, j).toContain("!inputs.mutate");
      expect(wf.jobs[j]!.if, j).toContain(NOT_PROBING);
    }
    for (const j of ["build", "voiceover", "nvda", "report", "gate"])
      expect(wf.jobs[j]!.if ?? "", j).not.toContain("inputs.probe");
  });

  test("each reader job passes the set to the suite as SR_PROBE; nothing else changes on its test step", () => {
    for (const job of ["voiceover", "nvda"]) {
      const s = steps(wf.jobs[job]!).filter((x) =>
        (x.run ?? "").includes("test:sr"),
      );
      expect(s).toHaveLength(1);
      expect(s[0]!.env?.SR_PROBE).toBe("${{ inputs.probe }}");
      expect(s[0]!.run).not.toContain("probe");
    }
  });

  test("build refuses mutate and probe together, before it installs", () => {
    const b = steps(wf.jobs.build!);
    const refuse = b.findIndex(
      (s) => s.if === `\${{ inputs.mutate && ${PROBING} }}`,
    );
    expect(refuse).toBeGreaterThanOrEqual(0);
    expect(b[refuse]!.run).toContain("exit 1");
    const install = b.findIndex((s) => (s.run ?? "").startsWith("bun install"));
    expect(refuse).toBeLessThan(install);
  });

  test("gate is told the probe set", () => {
    const s = steps(wf.jobs.gate!).find((x) =>
      (x.run ?? "").includes("gate.ts"),
    )!;
    expect(s.env?.PROBE).toBe("${{ inputs.probe }}");
  });

  test("the reader jobs keep their artifacts on every outcome", () => {
    for (const job of ["voiceover", "nvda"]) {
      const up = steps(wf.jobs[job]!).find((x) =>
        x.uses?.startsWith("actions/upload-artifact@"),
      )!;
      expect(up.if).toBe("${{ always() }}");
      expect(String(up.with?.path)).toContain("test-results/");
      expect(String(up.with?.path)).toContain("blob-report/");
    }
  });
});

describe("022as: VoiceOver's tests recorded", () => {
  const vo = () => steps(wf.jobs.voiceover!);
  const testAt = (j: Job) =>
    steps(j).findIndex((x) => (x.run ?? "").includes("test:sr"));
  const uploads = (j: Job) =>
    steps(j).filter((x) => x.uses?.startsWith("actions/upload-artifact@"));
  const paths = (s: { with?: Record<string, unknown> }) =>
    String(s.with?.path ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
  const VIDEO = "video-voiceover-${{ matrix.browser }}-${{ matrix.shard }}";

  test("the review's finding 2: a record input, auto by default, or off, failed or all", () => {
    const record = wf.on.workflow_dispatch.inputs.record;
    expect(record.type).toBe("choice");
    expect(record.options).toEqual(["auto", "off", "failed", "all"]);
    expect(record.default).toBe("auto");
    // Each option is a mode record.ts knows, but auto, which the step resolves.
    expect(record.options.slice(1)).toEqual([...RECORD_MODES]);
  });

  test("the VoiceOver test step records failed attempts on a push, every attempt on a probe run, or what record says; NVDA's records nothing", () => {
    const s = vo()[testAt(wf.jobs.voiceover!)]!;
    expect(s.env?.SR_RECORD).toBe(
      "${{ (!inputs.record || inputs.record == 'auto') && (inputs.probe && inputs.probe != 'none' && 'all' || 'failed') || inputs.record }}",
    );
    const n = steps(wf.jobs.nvda!)[testAt(wf.jobs.nvda!)]!;
    expect(n.env?.SR_RECORD).toBeUndefined();
  });

  test("the display is printed before the tests; not on NVDA", () => {
    const at = vo().findIndex((x) =>
      (x.run ?? "").includes("system_profiler SPDisplaysDataType"),
    );
    expect(at).toBeGreaterThanOrEqual(0);
    expect(at).toBeLessThan(testAt(wf.jobs.voiceover!));
    expect(vo()[at]!.run).toContain("|| true");
    expect(runs(wf.jobs.nvda!).some((x) => x.includes("system_profiler"))).toBe(
      false,
    );
  });

  test("the sr- artifact leaves the clips out, so report never downloads them", () => {
    const sr = uploads(wf.jobs.voiceover!).find((s) =>
      String(s.with?.name).startsWith("sr-voiceover-"),
    )!;
    // 022bf: and the caption frames (1.9 below).
    expect(paths(sr)).toEqual([
      "blob-report/",
      "test-results/",
      "!test-results/**/voiceover.mp4",
      "!test-results/**/captions/**",
      "recordings/",
    ]);
  });

  test("the clips and their times upload as their own artifact, after the tests, on every outcome, for 14 days", () => {
    const all = uploads(wf.jobs.voiceover!);
    const video = all.filter((s) => s.with?.name === VIDEO);
    expect(video).toHaveLength(1);
    const v = video[0]!;
    expect(v.if).toBe("${{ always() }}");
    // 022bf: with the captions and their frames (1.9 below).
    expect(paths(v)).toEqual([
      "test-results/**/voiceover.mp4",
      "test-results/**/recording.json",
      "test-results/**/captions.json",
      "test-results/**/captions/*.png",
    ]);
    expect(v.with?.["retention-days"]).toBe(14);
    expect(v.with?.["if-no-files-found"]).toBe("ignore");
    expect(vo().indexOf(v)).toBeGreaterThan(testAt(wf.jobs.voiceover!));
    // The sr- upload stays the job's first, as 022l's test reads it.
    expect(String(all[0]!.with?.name)).toStartWith("sr-voiceover-");
  });

  test("report's downloads match blob-* and sr-*, never video-*", () => {
    const patterns = steps(wf.jobs.report!)
      .filter((s) => s.uses?.startsWith("actions/download-artifact@"))
      .map((s) => String(s.with?.pattern));
    expect(patterns).toEqual(["blob-*", "sr-*"]);
    for (const p of patterns)
      expect(new Bun.Glob(p).match("video-voiceover-webkit-1")).toBe(false);
  });

  test("the nvda job uploads no video and excludes nothing", () => {
    // 022af adds NVDA's own log, on a probe run only (below).
    const n = uploads(wf.jobs.nvda!).filter((s) =>
      String(s.with?.name).startsWith("sr-nvda-"),
    );
    expect(n).toHaveLength(1);
    expect(paths(n[0]!)).toEqual(["blob-report/", "test-results/"]);
  });
});

describe("022af criterion 8: NVDA's own log on a probe run", () => {
  const PROBING = "${{ always() && inputs.probe && inputs.probe != 'none' }}";
  const nvda = () => steps(wf.jobs.nvda!);
  const testAt = () =>
    nvda().findIndex((x) => (x.run ?? "").includes("test:sr"));
  const LOG = "nvda-log-${{ matrix.browser }}-${{ matrix.shard }}";

  test("after the tests, on a probe run only, the job copies NVDA's log out of %TEMP% and uploads it for 14 days", () => {
    const copy = nvda().findIndex((s) => (s.run ?? "").includes("nvda.log"));
    expect(copy).toBeGreaterThan(testAt());
    const c = nvda()[copy]!;
    expect(c.if).toBe(PROBING);
    expect(c.shell).toBe("pwsh");
    expect(c.run).toContain("$env:TEMP");
    expect(c.run).toContain("nvda.log");
    expect(c.run).toContain("nvda-old.log");
    const up = nvda().filter(
      (s) =>
        s.uses?.startsWith("actions/upload-artifact@") && s.with?.name === LOG,
    );
    expect(up).toHaveLength(1);
    expect(up[0]!.if).toBe(PROBING);
    expect(String(up[0]!.with?.path).trim()).toBe("nvda-log/");
    expect(up[0]!.with?.["retention-days"]).toBe(14);
    expect(nvda().indexOf(up[0]!)).toBeGreaterThan(copy);
  });

  test("a normal run uploads nothing new: both steps are skipped without a probe set", () => {
    const ev = (inputs: Record<string, unknown>) =>
      nvda()
        .filter((s) => s.if === PROBING)
        .map(
          (s) => !!githubExpression(s.if!.replace("always() && ", ""), inputs),
        );
    expect(ev({}).length).toBe(2);
    expect(ev({})).toEqual([false, false]);
    expect(ev({ probe: "none" })).toEqual([false, false]);
    expect(ev({ probe: "019f" })).toEqual([true, true]);
    // report never downloads it: its name matches neither blob-* nor sr-*.
    expect(new Bun.Glob("sr-*").match("nvda-log-chromium-1")).toBe(false);
    expect(new Bun.Glob("blob-*").match("nvda-log-chromium-1")).toBe(false);
    // VoiceOver uploads no NVDA log.
    expect(
      steps(wf.jobs.voiceover!).some((s) =>
        String(s.with?.name ?? "").startsWith("nvda-log-"),
      ),
    ).toBe(false);
  });
});

describe("022bf 1.9: VoiceOver's caption reader in the workflow", () => {
  const vo = () => steps(wf.jobs.voiceover!);
  const testAt = () => vo().findIndex((x) => (x.run ?? "").includes("test:sr"));
  const BUILD = "bun tests/sr/ocr-build.ts";
  const paths = (s: { with?: Record<string, unknown> }) =>
    String(s.with?.path ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
  const upload = (prefix: string) =>
    vo().find(
      (s) =>
        s.uses?.startsWith("actions/upload-artifact@") &&
        String(s.with?.name).startsWith(prefix),
    )!;

  test("the helper is built in its own step before the test step: bounded at 2 minutes, and a failure fails no job", () => {
    const at = vo().findIndex((x) => x.run === BUILD);
    expect(at).toBeGreaterThanOrEqual(0);
    expect(at).toBeLessThan(testAt());
    const s = vo()[at]!;
    expect(s["timeout-minutes"]).toBe(2);
    expect(s["continue-on-error"]).toBe(true);
    // After the install, which it needs nothing from but the checkout.
    expect(at).toBeGreaterThan(
      vo().findIndex(
        (x) => x.run === "bun install --frozen-lockfile --ignore-scripts",
      ),
    );
    // Only the VoiceOver job builds it.
    for (const [name, job] of all(wf))
      if (name !== "voiceover")
        expect(runs(job).some((r) => r.includes("ocr-build"))).toBe(false);
  });

  test("the video- upload holds captions.json and the frames; the sr- upload leaves the frames out", () => {
    expect(paths(upload("video-voiceover-"))).toEqual([
      "test-results/**/voiceover.mp4",
      "test-results/**/recording.json",
      "test-results/**/captions.json",
      "test-results/**/captions/*.png",
    ]);
    expect(paths(upload("sr-voiceover-"))).toEqual([
      "blob-report/",
      "test-results/",
      "!test-results/**/voiceover.mp4",
      "!test-results/**/captions/**",
      "recordings/",
    ]);
  });

  test("report's downloads are unchanged, and the bootstrap's inputs match", () => {
    const patterns = steps(wf.jobs.report!)
      .filter((s) => s.uses?.startsWith("actions/download-artifact@"))
      .map((s) => String(s.with?.pattern));
    expect(patterns).toEqual(["blob-*", "sr-*"]);
    expect(boot.on.workflow_dispatch.inputs).toEqual(
      wf.on.workflow_dispatch.inputs,
    );
  });
});

/**
 * 022bu: the engines a file launches through Playwright's own modules, read
 * from its named imports. Any other mention of those modules (a namespace or
 * default import, `require`, `import()`, a re-export, or the module's name as
 * a bare string, as a spawned `playwright` command) is a path this reader
 * cannot follow, so it throws rather than miss an engine.
 */
const ENGINES = ["chromium", "firefox", "webkit"];
const PW = String.raw`@playwright\/test|playwright|playwright-core`;
function playwrightEngines(source: string): string[] {
  const found = new Set<string>();
  let named = 0;
  const imports = new RegExp(
    String.raw`\bimport\s+(type\s+)?\{([^}]*)\}\s*from\s*["'](?:${PW})["']`,
    "g",
  );
  for (const [, typeOnly, names] of source.matchAll(imports)) {
    named++;
    if (typeOnly) continue;
    for (const part of names!.split(",")) {
      const spec = part.trim();
      if (!spec || /^type\s/.test(spec)) continue;
      const name = spec.split(/\s+as\s+/)[0]!.trim();
      if (ENGINES.includes(name)) found.add(name);
    }
  }
  const mentions = [
    ...source.matchAll(new RegExp(`["'\`](?:${PW})["'\`]`, "g")),
  ].length;
  if (mentions !== named)
    throw new Error(
      `${mentions - named} mention(s) of Playwright that are not a named import`,
    );
  return [...found].sort();
}

/** 022bu: every source file under tests/smoke/, and the engines each launches. */
function smokeEngines(): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const file of new Bun.Glob("**/*.{ts,js,mts,mjs,cts,cjs}").scanSync(
    "tests/smoke",
  )) {
    if (/(^|[\\/])(node_modules|\.svelte-kit|build)[\\/]/.test(file)) continue;
    const path = `tests/smoke/${file}`;
    try {
      out.set(path, playwrightEngines(readFileSync(path, "utf8")));
    } catch (e) {
      throw new Error(`${path}: ${(e as Error).message}`);
    }
  }
  return out;
}

const SMOKE = /\btest:smoke\b|\btests\/smoke\b/;
const INSTALL = /\bplaywright install\b/;
const smokeJobs = (w: Workflow) =>
  all(w).filter(([, j]) => runs(j).some((r) => SMOKE.test(r)));
/** The engines a job's install steps name, and whether each step brings --with-deps. */
const installed = (j: Job) =>
  steps(j)
    .filter((s) => INSTALL.test(s.run ?? ""))
    .map((s) => {
      const words = s.run!.split(INSTALL)[1]!.trim().split(/\s+/);
      return {
        at: steps(j).indexOf(s),
        deps: words.includes("--with-deps"),
        engines: words.filter((w) => w && !w.startsWith("-")),
      };
    });

/** 022bu: what a job that runs the smoke suite lacks of the engines it launches. */
function installGaps(w: Workflow, engines: string[]): string[] {
  const gaps: string[] = [];
  for (const [name, j] of smokeJobs(w)) {
    const smoke = steps(j).findIndex((s) => SMOKE.test(s.run ?? ""));
    const before = installed(j).filter((i) => i.at < smoke);
    for (const i of before)
      if (!i.deps) gaps.push(`${name}: an install without --with-deps`);
    const have = new Set(before.flatMap((i) => i.engines));
    for (const e of engines) if (!have.has(e)) gaps.push(`${name} lacks ${e}`);
  }
  return gaps;
}

/** 022bu: a smoke job whose browser cache key does not name every engine it installs. */
function cacheGaps(w: Workflow): string[] {
  const gaps: string[] = [];
  for (const [name, j] of smokeJobs(w)) {
    const installs = installed(j);
    const engines = [...new Set(installs.flatMap((i) => i.engines))].sort();
    if (engines.length === 0) continue;
    const at = steps(j).findIndex(
      (s) =>
        s.uses?.startsWith("actions/cache@") &&
        s.with?.path === "~/.cache/ms-playwright",
    );
    if (at < 0 || at > Math.min(...installs.map((i) => i.at))) {
      gaps.push(`${name}: no browser cache before the install`);
      continue;
    }
    const key = String(steps(j)[at]!.with?.key);
    if (!key.endsWith(`-${engines.join("-")}`))
      gaps.push(`${name}: the key ${key} does not name ${engines.join(", ")}`);
  }
  return gaps;
}

describe("022bu: the job that runs the smoke suite installs the engines it launches", () => {
  test("the reader finds named engine imports and refuses every other path to Playwright", () => {
    expect(
      playwrightEngines(
        'import { chromium, firefox as fx, type BrowserType } from "@playwright/test";',
      ),
    ).toEqual(["chromium", "firefox"]);
    expect(
      playwrightEngines("import { webkit, devices } from 'playwright';"),
    ).toEqual(["webkit"]);
    expect(
      playwrightEngines('import type { Page } from "@playwright/test";'),
    ).toEqual([]);
    expect(playwrightEngines('import { run } from "./process.ts";')).toEqual(
      [],
    );
    for (const hidden of [
      'import * as pw from "playwright";',
      'import pw from "@playwright/test";',
      'const pw = require("playwright-core");',
      'const pw = await import("@playwright/test");',
      'export { firefox } from "playwright";',
      'await run(bin(app, "playwright", "test"), app);',
    ])
      expect(() => playwrightEngines(hidden)).toThrow("not a named import");
  });

  test("every engine a smoke test launches is installed, with its system packages, before the smoke step", () => {
    const files = smokeEngines();
    expect(files.get("tests/smoke/theme-shadow-root.test.ts")).toEqual(ENGINES);
    const engines = [...new Set([...files.values()].flat())].sort();
    expect(smokeJobs(wf).map(([name]) => name)).toEqual(["checks"]);
    expect(installGaps(wf, engines)).toEqual([]);
  });

  test("the browser cache key names every engine the smoke job installs", () => {
    expect(cacheGaps(wf)).toEqual([]);
  });

  test("the guard: the workflow before the fix lacks two engines, and the half fix keeps a key that never saves", () => {
    const at = (w: Workflow, pred: (s: Step) => boolean) =>
      steps(w.jobs.checks!).find(pred)!;
    const install = (s: Step) => INSTALL.test(s.run ?? "");
    const cache = (s: Step) => s.with?.path === "~/.cache/ms-playwright";
    const before = structuredClone(wf);
    at(before, install).run =
      "bun --bun playwright install --with-deps chromium";
    at(before, cache).with!.key =
      "playwright-${{ hashFiles('bun.lock') }}-chromium";
    expect(installGaps(before, ENGINES)).toEqual([
      "checks lacks firefox",
      "checks lacks webkit",
    ]);
    const half = structuredClone(before);
    at(half, install).run =
      "bun --bun playwright install --with-deps chromium firefox webkit";
    expect(installGaps(half, ENGINES)).toEqual([]);
    expect(cacheGaps(half)).toEqual([
      "checks: the key playwright-${{ hashFiles('bun.lock') }}-chromium does not name chromium, firefox, webkit",
    ]);
    const noDeps = structuredClone(half);
    at(noDeps, install).run =
      "bun --bun playwright install chromium firefox webkit";
    expect(installGaps(noDeps, ENGINES)).toEqual([
      "checks: an install without --with-deps",
    ]);
  });
});

describe("022 test 3: the bootstrap for main", () => {
  test("only workflow_dispatch, the same inputs, no push; one job that prints a line", () => {
    expect(Object.keys(boot.on)).toEqual(["workflow_dispatch"]);
    expect(boot.on.workflow_dispatch.inputs).toEqual(
      wf.on.workflow_dispatch.inputs,
    );
    expect(boot.name).toBe("matrix");
    expect(boot["run-name"]).toBe(wf["run-name"]);
    expect(boot.permissions).toEqual({ contents: "read" });
    expect(Object.keys(boot.jobs)).toEqual(["bootstrap"]);
    expect(runs(boot.jobs.bootstrap!)).toEqual([
      'echo "The full matrix lives on the release branch. Dispatch on that ref."',
    ]);
  });
});
