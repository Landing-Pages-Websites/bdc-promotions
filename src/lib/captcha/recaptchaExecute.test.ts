import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import {
  executeWithDeadline,
  type ExecuteOutcome,
} from "./recaptchaExecute.ts";

// Mocked timers make every row deterministic, so the production value is used
// as is rather than scaled down.
const WAIT_MS = 10_000;
const STEP_MS = 50;

type Schedule = typeof setTimeout;

function after<T>(schedule: Schedule, ms: number, value: T): Promise<T> {
  return new Promise((resolve) => schedule(() => resolve(value), ms));
}

const flush = () => new Promise((r) => setImmediate(r));

/** Counts timers the module leaves running, which is the 2026-10 defect. */
function trackTimers() {
  const realSet = globalThis.setTimeout;
  const realClear = globalThis.clearTimeout;
  const live = new Set<unknown>();
  globalThis.setTimeout = ((fn: () => void, ms?: number) => {
    const handle = realSet(() => {
      live.delete(handle);
      fn();
    }, ms);
    live.add(handle);
    return handle;
  }) as Schedule;
  globalThis.clearTimeout = ((handle: unknown) => {
    live.delete(handle);
    realClear(handle as ReturnType<typeof setTimeout>);
  }) as typeof clearTimeout;
  return {
    live,
    restore() {
      globalThis.setTimeout = realSet;
      globalThis.clearTimeout = realClear;
    },
  };
}

/**
 * Run one execute under mocked time. The row's own timers use the mocked but
 * untracked scheduler, so only the module's deadline counts as lingering.
 */
async function run(
  t: TestContext,
  execute: (schedule: Schedule) => Promise<string>,
) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const schedule = globalThis.setTimeout;
  const timers = trackTimers();
  try {
    let outcome: ExecuteOutcome | undefined;
    void executeWithDeadline(() => execute(schedule), WAIT_MS).then((o) => {
      outcome = o;
    });
    let elapsed = 0;
    await flush();
    while (outcome === undefined && elapsed < WAIT_MS * 3) {
      t.mock.timers.tick(STEP_MS);
      elapsed += STEP_MS;
      await flush();
    }
    return { outcome, elapsed, lingering: timers.live.size };
  } finally {
    timers.restore();
  }
}

type Row = {
  name: string;
  execute: (schedule: Schedule) => Promise<string>;
  want: ExecuteOutcome;
  settlesAtMs: number;
};

const rows: Row[] = [
  {
    name: "frictionless execute returns its token",
    execute: () => Promise.resolve("tok"),
    want: { token: "tok" },
    settlesAtMs: 0,
  },
  {
    name: "a slow execute that beats the deadline returns its token",
    execute: (s) => after(s, WAIT_MS - 1_000, "tok"),
    want: { token: "tok" },
    settlesAtMs: WAIT_MS - 1_000,
  },
  {
    name: "an abandoned challenge times out at the deadline",
    execute: () => new Promise<string>(() => {}),
    want: { token: null, reason: "execute_timeout" },
    settlesAtMs: WAIT_MS,
  },
  {
    name: "a token arriving after the deadline does not overwrite the timeout",
    execute: (s) => after(s, WAIT_MS + 5_000, "late"),
    want: { token: null, reason: "execute_timeout" },
    settlesAtMs: WAIT_MS,
  },
  {
    name: "execute rejecting is a failure, not a timeout",
    execute: () => Promise.reject(new Error("boom")),
    want: { token: null, reason: "execute_failed" },
    settlesAtMs: 0,
  },
  {
    name: "execute throwing synchronously is a failure",
    execute: () => {
      throw new Error("widget gone");
    },
    want: { token: null, reason: "execute_failed" },
    settlesAtMs: 0,
  },
  {
    name: "an empty token is a failure",
    execute: () => Promise.resolve(""),
    want: { token: null, reason: "execute_failed" },
    settlesAtMs: 0,
  },
];

for (const row of rows) {
  test(row.name, async (t) => {
    const { outcome, elapsed, lingering } = await run(t, row.execute);
    assert.deepEqual(outcome, row.want);
    assert.equal(elapsed, row.settlesAtMs);
    // A deadline timer that outlived a settled execute is what reported a
    // timeout for leads that had already been sent.
    assert.equal(lingering, 0, "no deadline timer may outlive the outcome");
  });
}
