import { isAbsolute, relative, resolve, sep } from 'node:path';

type TestWindow = { startedAt: string; endedAt: string; duration?: number };

/** One observer per Cypress worker. Epoch times can be compared with Jenkins and the browser's test window. */
export class FunctionalSpecTimings {
  private current?: { path: string; label: string; startedAt: number };

  constructor(
    private readonly projectRoot: string,
    private readonly worker: string,
  ) {}

  /** Cypress can re-enter before:spec on a browser reload within the same feature. */
  startSpec(spec: string): boolean {
    if (this.current?.path === spec) return false;
    this.current = { path: spec, label: this.pathLabel(spec), startedAt: Date.now() };
    this.mark('before:spec');
    return true;
  }

  mark(event: string, fields: Record<string, string | number | undefined> = {}): void {
    // eslint-disable-next-line no-console
    console.log(
      '[functional-timing] ' +
        JSON.stringify({ at: Date.now(), worker: this.worker, spec: this.current?.label, event, ...fields }),
    );
  }

  /** Time each Webpack request separately because the support and feature bundles can overlap. */
  async preprocess<T>(filePath: string, compile: () => PromiseLike<T>): Promise<T> {
    const file = this.pathLabel(filePath);
    const startedAt = Date.now();
    const fields = { file, spec: filePath.endsWith('.feature') ? file : this.current?.label };
    this.mark('preprocess:start', fields);
    try {
      return await compile();
    } finally {
      this.mark('preprocess:end', { ...fields, durationMs: Date.now() - startedAt });
    }
  }

  /** The returned callback includes the existing result handler and evidence cleanup in the final timing. */
  afterSpec(spec: string, stats?: TestWindow): () => void {
    const enteredAt = Date.now();
    const startedAt = this.current?.path === spec ? this.current.startedAt : undefined;
    const label = this.pathLabel(spec);
    const testsStart = Date.parse(stats?.startedAt ?? '');
    const testsEnd = Date.parse(stats?.endedAt ?? '');
    this.mark('after:spec', {
      spec: label,
      beforeTestsMs: startedAt !== undefined && testsStart >= startedAt ? testsStart - startedAt : undefined,
      testsMs: stats?.duration,
      afterTestsMs: Number.isFinite(testsEnd) && testsEnd <= enteredAt ? enteredAt - testsEnd : undefined,
    });
    return () => {
      const endedAt = Date.now();
      this.mark('spec:end', {
        spec: label,
        afterSpecHookMs: endedAt - enteredAt,
        specElapsedMs: startedAt === undefined ? undefined : endedAt - startedAt,
      });
      this.current = undefined;
    };
  }

  private pathLabel(input: string): string {
    const path = relative(this.projectRoot, resolve(this.projectRoot, input));
    return path === '..' || path.startsWith('..' + sep) || isAbsolute(path) ? '<external>' : path;
  }
}

type AfterRunTask = () => Promise<void>;

/** Flush one worker's reports and evidence, recording each phase before it starts so interruptions remain visible. */
export function finalizeCypressRun(
  timings: FunctionalSpecTimings | undefined,
  tasks: {
    ensureAccountCaptureFile: AfterRunTask;
    finishCucumber: AfterRunTask;
    releaseEvidenceResetLock: AfterRunTask;
    cleanupEmptyScreenshotDirs: AfterRunTask;
  },
): Promise<void> {
  const measure = async (event: string, task: AfterRunTask): Promise<void> => {
    if (!timings) return task();
    const start = Date.now();
    timings.mark(`${event}:start`, { at: start, spec: undefined });
    try {
      await task();
    } finally {
      const end = Date.now();
      timings.mark(`${event}:end`, { at: end, spec: undefined, durationMs: end - start });
    }
  };

  return measure('after:run', async () => {
    await measure('after:run:account-capture', tasks.ensureAccountCaptureFile);
    try {
      await measure('after:run:cucumber', tasks.finishCucumber);
    } finally {
      await measure('after:run:release-lock', tasks.releaseEvidenceResetLock);
      await measure('after:run:screenshot-cleanup', tasks.cleanupEmptyScreenshotDirs);
    }
  });
}
