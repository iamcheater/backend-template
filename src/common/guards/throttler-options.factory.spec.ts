import { ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createThrottlerOptions,
  INTERNAL_API_KEY_HEADER,
  VISITOR_IP_HEADER,
} from './throttler-options.factory';

const INTERNAL_KEY = 'k'.repeat(32);

const buildSkipIf = (config: Record<string, string | undefined>) => {
  const configService = {
    get: (key: string) => config[key],
  } as unknown as ConfigService;
  const options = createThrottlerOptions(configService);

  if (Array.isArray(options) || !options.skipIf) {
    throw new Error('expected throttler options with skipIf');
  }

  return options.skipIf;
};

const contextWithHeaders = (
  headers: Record<string, string>,
): ExecutionContext =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ headers }) }),
  }) as unknown as ExecutionContext;

describe('createThrottlerOptions', () => {
  it('skips throttling locally', () => {
    const skipIf = buildSkipIf({ 'app.nodeEnv': 'local' });

    expect(skipIf(contextWithHeaders({}))).toBe(true);
  });

  it('throttles requests without an internal key outside local', () => {
    const skipIf = buildSkipIf({
      'app.nodeEnv': 'production',
      'app.internalApiKey': INTERNAL_KEY,
    });

    expect(skipIf(contextWithHeaders({}))).toBe(false);
  });

  it('skips throttling when the internal key matches', () => {
    const skipIf = buildSkipIf({
      'app.nodeEnv': 'production',
      'app.internalApiKey': INTERNAL_KEY,
    });

    expect(
      skipIf(contextWithHeaders({ [INTERNAL_API_KEY_HEADER]: INTERNAL_KEY })),
    ).toBe(true);
  });

  it('throttles when the internal key is wrong', () => {
    const skipIf = buildSkipIf({
      'app.nodeEnv': 'production',
      'app.internalApiKey': INTERNAL_KEY,
    });

    expect(
      skipIf(contextWithHeaders({ [INTERNAL_API_KEY_HEADER]: 'wrong' })),
    ).toBe(false);
  });

  it('never skips when no internal key is configured', () => {
    const skipIf = buildSkipIf({ 'app.nodeEnv': 'production' });

    expect(skipIf(contextWithHeaders({ [INTERNAL_API_KEY_HEADER]: '' }))).toBe(
      false,
    );
  });

  describe('requests the website forwards for a visitor', () => {
    const config = {
      'app.nodeEnv': 'production',
      'app.internalApiKey': INTERNAL_KEY,
    };
    const trackerOf = (headers: Record<string, string>) => {
      const options = createThrottlerOptions({
        get: (key: string) => config[key as keyof typeof config],
      } as unknown as ConfigService);

      if (Array.isArray(options) || !options.getTracker) {
        throw new Error('expected throttler options with getTracker');
      }

      return options.getTracker(
        { headers, ip: '10.0.0.1' },
        contextWithHeaders(headers),
      );
    };

    it('are throttled, counted against the visitor', async () => {
      const headers = {
        [INTERNAL_API_KEY_HEADER]: INTERNAL_KEY,
        [VISITOR_IP_HEADER]: '203.0.113.7',
      };

      expect(buildSkipIf(config)(contextWithHeaders(headers))).toBe(false);
      await expect(trackerOf(headers)).resolves.toBe('203.0.113.7');
    });

    it('cannot be faked without the internal key', async () => {
      await expect(
        trackerOf({ [VISITOR_IP_HEADER]: '203.0.113.7' }),
      ).resolves.toBe('10.0.0.1');
    });
  });
});
