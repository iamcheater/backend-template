import { ConfigService } from '@nestjs/config';
import { SpamCheckFailedException } from './exceptions';
import { SpamProtectionService } from './spam-protection.service';

describe('SpamProtectionService', () => {
  const serviceWith = (secretKey?: string) =>
    new SpamProtectionService({
      get: () => secretKey,
    } as unknown as ConfigService);
  let fetchMock: jest.SpyInstance;

  const answerWith = (success: boolean) =>
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ success })));

  beforeEach(() => {
    fetchMock = jest.spyOn(global, 'fetch');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('accepts everything when it is not configured', async () => {
    await expect(serviceWith().verify()).resolves.toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('accepts a token Turnstile confirms', async () => {
    answerWith(true);

    await expect(serviceWith('secret').verify('ok')).resolves.toBeUndefined();
  });

  it('rejects a missing token without calling Turnstile', async () => {
    await expect(serviceWith('secret').verify()).rejects.toThrow(
      SpamCheckFailedException,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects a token Turnstile refuses, and when Turnstile is down', async () => {
    answerWith(false);
    await expect(serviceWith('secret').verify('bad')).rejects.toThrow(
      SpamCheckFailedException,
    );

    fetchMock.mockRejectedValue(new Error('down'));
    await expect(serviceWith('secret').verify('ok')).rejects.toThrow(
      SpamCheckFailedException,
    );
  });
});
