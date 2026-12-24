import { corsOptions } from './cors';

describe('corsOptions', () => {
  it('allows each origin of the comma-separated WEB_ORIGIN list', () => {
    const options = corsOptions({ WEB_ORIGIN: 'http://localhost:5173, https://app.test' });
    expect(options.origin).toEqual(['http://localhost:5173', 'https://app.test']);
    expect(options.methods).toEqual(['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS']);
    expect(options.allowedHeaders).toEqual(['Authorization', 'Content-Type']);
  });

  it('allows no origin when WEB_ORIGIN is unset', () => {
    expect(corsOptions({}).origin).toEqual([]);
  });
});
