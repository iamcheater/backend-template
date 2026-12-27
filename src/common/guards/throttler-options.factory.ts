import { timingSafeEqual } from 'crypto';
import { ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { minutes, ThrottlerModuleOptions } from '@nestjs/throttler';
import { Request } from 'express';

export const INTERNAL_API_KEY_HEADER = 'x-internal-key';
export const VISITOR_IP_HEADER = 'x-visitor-ip';

const UNTHROTTLED_ENVIRONMENTS = ['local', 'test'];

export const DEFAULT_THROTTLE = { limit: 120, ttl: minutes(1) };

const hasValidInternalKey = (
  request: Request,
  internalApiKey: string | undefined,
): boolean => {
  const providedKey = request.headers[INTERNAL_API_KEY_HEADER];

  if (!internalApiKey || typeof providedKey !== 'string') {
    return false;
  }

  const expected = Buffer.from(internalApiKey);
  const provided = Buffer.from(providedKey);

  return (
    expected.length === provided.length && timingSafeEqual(expected, provided)
  );
};

const visitorIpOf = (request: Request): string | undefined => {
  const visitorIp = request.headers[VISITOR_IP_HEADER];

  return typeof visitorIp === 'string' && visitorIp ? visitorIp : undefined;
};

export const createThrottlerOptions = (
  configService: ConfigService,
): ThrottlerModuleOptions => {
  const nodeEnv = configService.get<string>('app.nodeEnv') ?? 'local';
  const internalApiKey = configService.get<string>('app.internalApiKey');

  return {
    throttlers: [DEFAULT_THROTTLE],
    getTracker: (request: Record<string, unknown>) => {
      const httpRequest = request as unknown as Request;
      const visitorIp = hasValidInternalKey(httpRequest, internalApiKey)
        ? visitorIpOf(httpRequest)
        : undefined;

      return Promise.resolve(visitorIp ?? httpRequest.ip ?? '');
    },
    skipIf: (context: ExecutionContext) => {
      const request = context.switchToHttp().getRequest<Request>();

      return (
        UNTHROTTLED_ENVIRONMENTS.includes(nodeEnv) ||
        (hasValidInternalKey(request, internalApiKey) && !visitorIpOf(request))
      );
    },
  };
};
