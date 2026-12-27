import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from 'src/app.module';
import {
  adminRepositoryOf,
  captureFetch,
  CapturedRequest,
  createAdmin,
  E2E_ADMIN_PASSWORD,
  flushAsyncWork,
  loginAdmin,
  overrideEnv,
  startApp,
  waitFor,
} from './helpers';

describe('Admin password reset (e2e)', () => {
  let app: INestApplication;
  let restoreEnv: () => void;
  let sent: CapturedRequest[];

  const email = 'e2e-password-reset@example.com';
  const newPassword = 'NewAdminPass456!';
  const server = (): App => app.getHttpServer() as App;

  const requestReset = (address: string, language = 'en') =>
    request(server())
      .post('/admin/forgot-password')
      .set('x-language', language)
      .send({ email: address });
  const reset = (token: string, password: string) =>
    request(server()).post('/admin/reset-password').send({ token, password });
  const check = (token: string) =>
    request(server()).get('/admin/reset-password/check').query({ token });

  const receiveToken = async (): Promise<string> => {
    await requestReset(email).expect(200);
    await waitFor(() => expect(sent).toHaveLength(1));
    const text = sent[0].body.text as string;

    return new URL(/https:\S+/.exec(text)![0]).searchParams.get('token')!;
  };

  beforeAll(async () => {
    restoreEnv = overrideEnv({
      RESEND_API_KEY: 're_e2e',
      EMAIL_FROM: 'Site <no-reply@example.com>',
      ADMIN_DASHBOARD_URL: 'https://admin.example.com/',
    });
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await startApp(app);
  });

  beforeEach(async () => {
    await createAdmin(app, email);
    sent = captureFetch();
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await adminRepositoryOf(app).delete({ email });
  });

  afterAll(async () => {
    await app.close();
    restoreEnv();
  });

  it('emails a link to the dashboard, in the requested language', async () => {
    await requestReset(email, 'ru').expect(200);
    await waitFor(() => expect(sent).toHaveLength(1));

    expect(sent[0].url).toBe('https://api.resend.com/emails');
    expect(sent[0].body).toMatchObject({
      to: [email],
      subject: 'Сброс пароля',
    });
    expect(sent[0].body.text).toContain(
      'https://admin.example.com/reset-password?token=',
    );
    expect(sent[0].body.text).toContain('30 минут');
  });

  it('answers the same for an unknown email, sending nothing', async () => {
    const known = await requestReset(email).expect(200);
    const unknown = await requestReset('nobody@example.com').expect(200);

    expect(unknown.body).toEqual(known.body);
    await flushAsyncWork();
    expect(sent).toHaveLength(1);
  });

  it('sets the new password, and the link works only once', async () => {
    const token = await receiveToken();

    await check(token).expect(200);
    await reset(token, newPassword).expect(200);

    await request(server())
      .post('/admin/login')
      .send({ email, password: E2E_ADMIN_PASSWORD })
      .expect(401);
    await request(server())
      .post('/admin/login')
      .send({ email, password: newPassword })
      .expect(201);
    await check(token).expect(400);
    await reset(token, 'AnotherPass789!').expect(400);
  });

  it('rejects a weak password without using up the link', async () => {
    const token = await receiveToken();

    await reset(token, 'weak').expect(400);
    await check(token).expect(200);
  });

  it('rejects garbage, and a login token used as a reset token', async () => {
    await check('garbage').expect(400);
    await check(await loginAdmin(app, email)).expect(400);
  });

  it('does not accept a reset token as a login', async () => {
    await request(server())
      .get('/admin/me')
      .set('Authorization', `Bearer ${await receiveToken()}`)
      .expect(401);
  });

  it('rejects an expired link', async () => {
    const token = await receiveToken();
    const now = Date.now();
    jest.spyOn(Date, 'now').mockReturnValue(now + 31 * 60 * 1000);

    await check(token).expect(400);
  });

  it('rejects the link of a deleted admin', async () => {
    const token = await receiveToken();
    await adminRepositoryOf(app).delete({ email });

    await check(token).expect(400);
  });
});
