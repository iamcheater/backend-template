import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import sharp from 'sharp';
import request from 'supertest';
import { App } from 'supertest/types';
import { Repository } from 'typeorm';
import { AppModule } from 'src/app.module';
import { MediaAssetEntity } from 'src/core/media/entities';
import { MediaStatus } from 'src/core/media/enums';
import { S3Service } from 'src/core/media/s3.service';
import { RevalidationService } from 'src/core/revalidation/revalidation.service';
import { ExampleContentEntity } from 'src/features/example-content/entities';
import {
  adminRepositoryOf,
  createAdmin,
  flushAsyncWork,
  loginAdmin,
  startApp,
  waitFor,
} from './helpers';

interface ItemBody {
  id: number;
  title: Record<string, string>;
  description: Record<string, string> | null;
  imageKey: string | null;
  imageUrl: string | null;
  position: number;
  isActive: boolean;
}

describe('Example content (e2e)', () => {
  let app: INestApplication;
  let repository: Repository<ExampleContentEntity>;
  let mediaRepository: Repository<MediaAssetEntity>;
  let token: string;

  const adminEmail = 'e2e-example-content@example.com';
  const s3Service = {
    publicUrl: (key: string) => `https://media.test/${key}`,
    getObjectBuffer: jest.fn(),
    putObject: jest.fn().mockResolvedValue(undefined),
    deleteObject: jest.fn().mockResolvedValue(undefined),
  };
  const revalidate = jest.fn().mockResolvedValue(undefined);

  const server = (): App => app.getHttpServer() as App;
  const asAdmin = (method: 'get' | 'post' | 'patch' | 'delete', path = '') =>
    request(server())
      [method](`/example-content${path}`)
      .set('Authorization', `Bearer ${token}`);
  const createItem = async (body: object): Promise<ItemBody> => {
    const response = await asAdmin('post').send(body).expect(201);

    return (response.body as { data: ItemBody }).data;
  };
  const activeItems = async (language: string) => {
    const response = await request(server())
      .get('/example-content/active')
      .set('x-language', language)
      .expect(200);

    return (response.body as { data: Record<string, unknown>[] }).data;
  };

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(S3Service)
      .useValue(s3Service)
      .overrideProvider(RevalidationService)
      .useValue({ revalidate })
      .compile();

    app = moduleFixture.createNestApplication();
    await startApp(app);
    repository = app.get(getRepositoryToken(ExampleContentEntity));
    mediaRepository = app.get(getRepositoryToken(MediaAssetEntity));
    s3Service.getObjectBuffer.mockResolvedValue(
      await sharp({
        create: { width: 4, height: 4, channels: 3, background: '#fff' },
      })
        .png()
        .toBuffer(),
    );
    await createAdmin(app, adminEmail);
    token = await loginAdmin(app, adminEmail);
  });

  beforeEach(() => {
    revalidate.mockClear();
    s3Service.deleteObject.mockClear();
  });

  afterEach(async () => {
    await flushAsyncWork();
    await repository.createQueryBuilder().delete().execute();
    await mediaRepository
      .createQueryBuilder()
      .delete()
      .where('key LIKE :prefix', { prefix: 'example-image/%' })
      .execute();
  });

  afterAll(async () => {
    await adminRepositoryOf(app).delete({ email: adminEmail });
    await app.close();
  });

  it('requires an admin token on every admin route', async () => {
    await request(server()).get('/example-content').expect(401);
    await request(server()).get('/example-content/1').expect(401);
    await request(server()).post('/example-content').send({}).expect(401);
    await request(server()).patch('/example-content/1').send({}).expect(401);
    await request(server()).delete('/example-content/1').expect(401);
  });

  it('shows only active items to the public, in order and in their language', async () => {
    await createItem({ title: { en: 'Second', hy: 'Երկրորդ' }, position: 2 });
    await createItem({ title: { en: 'First' }, position: 1 });
    await createItem({ title: { en: 'Hidden' }, isActive: false });

    const items = await activeItems('hy');

    expect(items.map((item) => item.title)).toEqual(['First', 'Երկրորդ']);
    expect(Object.keys(items[0]).sort()).toEqual([
      'description',
      'id',
      'imageUrl',
      'title',
    ]);
  });

  it('requires the default language and rejects unsupported ones', async () => {
    await asAdmin('post')
      .send({ title: { hy: 'Միայն' } })
      .expect(400);
    await asAdmin('post')
      .send({ title: { en: 'One', de: 'Eins' } })
      .expect(400);
  });

  it('merges translations on update, and clears an emptied description', async () => {
    const { id } = await createItem({
      title: { en: 'Title', ru: 'Заголовок' },
      description: { en: 'Text' },
    });

    const response = await asAdmin('patch', `/${id}`)
      .send({ title: { ru: '', hy: 'Վերնագիր' }, description: { en: '' } })
      .expect(200);

    expect((response.body as { data: ItemBody }).data).toMatchObject({
      title: { en: 'Title', hy: 'Վերնագիր' },
      description: null,
    });
  });

  it('pages and searches the admin list', async () => {
    await createItem({ title: { en: 'Red apple' }, position: 1 });
    await createItem({ title: { en: 'Green apple' }, position: 2 });
    await createItem({ title: { en: 'Pear' }, position: 3 });

    const response = await asAdmin('get')
      .query({ search: 'APPLE', take: 1, page: 2 })
      .expect(200);
    const { data, meta } = (
      response.body as {
        data: { data: ItemBody[]; meta: Record<string, unknown> };
      }
    ).data;

    expect(data.map((item) => item.title.en)).toEqual(['Green apple']);
    expect(meta).toMatchObject({
      page: 2,
      take: 1,
      itemCount: 2,
      pageCount: 2,
    });
  });

  it('attaches an image and processes its variants after the commit', async () => {
    const { id, imageUrl } = await createItem({
      title: { en: 'With image' },
      imageKey: 'example-image/one.png',
    });

    expect(imageUrl).toBe('https://media.test/example-image/one.png');
    await flushAsyncWork();
    await flushAsyncWork();
    const { image } = await repository.findOneByOrFail({ id });
    expect(image?.status).toBe(MediaStatus.READY);
    expect(image?.variants?.full).toBe('example-image/one-full.webp');
  });

  it('deletes replaced and removed images from storage', async () => {
    const { id } = await createItem({
      title: { en: 'With image' },
      imageKey: 'example-image/old.png',
    });
    await flushAsyncWork();

    await asAdmin('patch', `/${id}`)
      .send({ imageKey: 'example-image/new.png' })
      .expect(200);
    await waitFor(() =>
      expect(s3Service.deleteObject).toHaveBeenCalledWith(
        'example-image/old.png',
      ),
    );

    await asAdmin('delete', `/${id}`).expect(200);
    await waitFor(() =>
      expect(s3Service.deleteObject).toHaveBeenCalledWith(
        'example-image/new.png',
      ),
    );
    await asAdmin('get', `/${id}`).expect(404);
  });

  it('rejects an image uploaded for something else, saving nothing', async () => {
    await asAdmin('post')
      .send({ title: { en: 'Wrong' }, imageKey: 'other/one.png' })
      .expect(400);

    await expect(repository.count()).resolves.toBe(0);
  });

  it('refreshes the website after create, update and delete', async () => {
    const { id } = await createItem({ title: { en: 'Title' } });
    await waitFor(() => expect(revalidate).toHaveBeenCalledTimes(1));
    await asAdmin('patch', `/${id}`).send({ position: 5 }).expect(200);
    await waitFor(() => expect(revalidate).toHaveBeenCalledTimes(2));
    await asAdmin('delete', `/${id}`).expect(200);
    await waitFor(() => expect(revalidate).toHaveBeenCalledTimes(3));

    expect(revalidate).toHaveBeenCalledWith(['example-content']);
  });

  it('answers 404 for a missing item', async () => {
    await asAdmin('patch', '/999999').send({ position: 1 }).expect(404);
    await asAdmin('delete', '/999999').expect(404);
  });
});
