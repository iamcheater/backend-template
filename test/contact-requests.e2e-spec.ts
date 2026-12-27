import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { App } from 'supertest/types';
import { Repository } from 'typeorm';
import { AppModule } from 'src/app.module';
import { NotifierService } from 'src/core/notifications';
import { ContactRequestEntity } from 'src/features/contact-requests/entities';
import {
  adminRepositoryOf,
  captureFetch,
  createAdmin,
  loginAdmin,
  overrideEnv,
  startApp,
} from './helpers';

describe('Contact requests (e2e)', () => {
  let app: INestApplication;
  let repository: Repository<ContactRequestEntity>;
  let token: string;
  let isHuman: boolean;
  let restoreEnv: () => void;

  const adminEmail = 'e2e-contact-requests@example.com';
  const notify = jest.fn().mockResolvedValue(undefined);
  const validRequest = {
    name: ' Anna ',
    phone: '055123456',
    message: 'Please call me',
    language: 'hy',
    sourcePage: 'contact',
    consentAccepted: true,
    spamToken: 'token',
  };

  const server = (): App => app.getHttpServer() as App;
  const submit = (body: object) =>
    request(server()).post('/contact-requests').send(body);
  const list = (query: object = {}) =>
    request(server())
      .get('/contact-requests')
      .query(query)
      .set('Authorization', `Bearer ${token}`);

  beforeAll(async () => {
    restoreEnv = overrideEnv({ TURNSTILE_SECRET_KEY: 'e2e-secret' });
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(NotifierService)
      .useValue({ notify })
      .compile();

    app = moduleFixture.createNestApplication();
    await startApp(app);
    repository = app.get(getRepositoryToken(ContactRequestEntity));
    await createAdmin(app, adminEmail);
    token = await loginAdmin(app, adminEmail);
  });

  beforeEach(() => {
    isHuman = true;
    notify.mockClear();
    captureFetch(() => new Response(JSON.stringify({ success: isHuman })));
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    notify.mockResolvedValue(undefined);
    await repository.createQueryBuilder().delete().execute();
  });

  afterAll(async () => {
    await adminRepositoryOf(app).delete({ email: adminEmail });
    await app.close();
    restoreEnv();
  });

  it('stores a request and notifies the team', async () => {
    await submit(validRequest).expect(201);

    const [saved] = await repository.find();
    expect(saved).toMatchObject({ name: 'Anna', email: null, language: 'hy' });
    expect(notify).toHaveBeenCalledWith(
      expect.objectContaining({
        title: `New contact request #${saved.id}`,
        adminPath: `/contact-requests?search=%23${saved.id}`,
      }),
    );
  });

  it('rejects a request that fails the spam check', async () => {
    isHuman = false;

    await submit(validRequest).expect(400);
    await submit({ ...validRequest, spamToken: undefined }).expect(400);
    await expect(repository.count()).resolves.toBe(0);
  });

  it('pretends to accept a bot that fills the hidden field', async () => {
    await submit({ ...validRequest, website: 'https://spam.test' }).expect(201);

    await expect(repository.count()).resolves.toBe(0);
    expect(notify).not.toHaveBeenCalled();
  });

  it('names the invalid fields', async () => {
    const response = await submit({
      ...validRequest,
      phone: '1',
      message: '',
      consentAccepted: false,
    }).expect(400);
    const { errors } = response.body as { errors: { field: string }[] };

    expect(errors.map((error) => error.field).sort()).toEqual([
      'consentAccepted',
      'message',
      'phone',
    ]);
  });

  it('lets only admins list, search and delete', async () => {
    await submit(validRequest).expect(201);
    await submit({ ...validRequest, name: 'Boris' }).expect(201);
    const boris = await repository.findOneByOrFail({ name: 'Boris' });

    await request(server()).get('/contact-requests').expect(401);
    await request(server()).delete(`/contact-requests/${boris.id}`).expect(401);

    const response = await list({ search: `#${boris.id}` }).expect(200);
    expect(
      (response.body as { data: { data: { name: string }[] } }).data.data,
    ).toEqual([expect.objectContaining({ name: 'Boris' })]);

    const remove = () =>
      request(server())
        .delete(`/contact-requests/${boris.id}`)
        .set('Authorization', `Bearer ${token}`);
    await remove().expect(200);
    await remove().expect(404);
  });
});
