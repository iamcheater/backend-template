export interface CapturedRequest {
  url: string;
  body: Record<string, unknown>;
}

export function captureFetch(
  answer: () => Response = () => new Response('{}', { status: 200 }),
): CapturedRequest[] {
  const captured: CapturedRequest[] = [];

  jest.spyOn(global, 'fetch').mockImplementation((input, init) => {
    captured.push({
      url: input as string,
      body: JSON.parse(init?.body as string) as Record<string, unknown>,
    });
    return Promise.resolve(answer());
  });

  return captured;
}
