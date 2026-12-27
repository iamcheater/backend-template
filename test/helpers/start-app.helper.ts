import { INestApplication } from '@nestjs/common';

const LOOPBACK_HOST = '127.0.0.1';
const ANY_FREE_PORT = 0;

export async function startApp(app: INestApplication): Promise<void> {
  await app.listen(ANY_FREE_PORT, LOOPBACK_HOST);
}
