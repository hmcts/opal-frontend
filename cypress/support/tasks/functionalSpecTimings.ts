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
