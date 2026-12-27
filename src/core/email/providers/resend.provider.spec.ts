import { ConfigService } from '@nestjs/config';
import { RESEND_EMAILS_URL, ResendProvider } from './resend.provider';

describe('ResendProvider', () => {
  const message = {
    to: 'admin@example.com',
    subject: 'Subject',
    text: 'Text',
    html: '<p>Text</p>',
  };
  const providerWith = (values: Record<string, string>) =>
    new ResendProvider({
      get: (key: string) => values[key],
    } as unknown as ConfigService);
  const configured = {
    'email.resendApiKey': 're_test',
    'email.from': 'Site <no-reply@example.com>',
  };
  let fetchMock: jest.SpyInstance;

  beforeEach(() => {
    fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response('{}', { status: 200 }));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('sends the message through the Resend API', async () => {
    await providerWith(configured).send(message);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(RESEND_EMAILS_URL);
    expect(init.headers).toMatchObject({ Authorization: 'Bearer re_test' });
    expect(JSON.parse(init.body as string)).toEqual({
      ...message,
      from: 'Site <no-reply@example.com>',
      to: ['admin@example.com'],
    });
  });

  it('skips quietly when it is not configured', async () => {
    await providerWith({}).send(message);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws when Resend refuses the message', async () => {
    fetchMock.mockResolvedValue(new Response('bad domain', { status: 403 }));

    await expect(providerWith(configured).send(message)).rejects.toThrow('403');
  });
});
