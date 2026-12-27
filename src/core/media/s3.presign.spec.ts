import { ConfigService } from '@nestjs/config';
import { S3Service } from './s3.service';

describe('S3Service presigned uploads', () => {
  const values: Record<string, string> = {
    'aws.region': 'eu-north-1',
    'aws.accessKeyId': 'test-key',
    'aws.secretAccessKey': 'test-secret',
    'aws.bucket': 'test-bucket',
  };
  const service = new S3Service({
    get: (key: string) => values[key],
  } as unknown as ConfigService);

  it('signs the content length, so storage rejects a file of another size', async () => {
    const url = new URL(
      await service.presignPutUrl('example-image/1.jpg', 'image/jpeg', 2048),
    );

    expect(url.searchParams.get('X-Amz-SignedHeaders')).toContain(
      'content-length',
    );
  });

  it('does not embed a checksum of an empty body', async () => {
    const url = await service.presignPutUrl(
      'example-image/1.jpg',
      'image/jpeg',
      2048,
    );

    expect(url).not.toContain('checksum');
  });
});
