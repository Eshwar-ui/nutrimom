import { Logger } from '@nestjs/common';
import { validateEnv } from './env.validation';

const base = {
  DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
  JWT_ACCESS_SECRET: 'a',
  JWT_REFRESH_SECRET: 'b',
  RAZORPAY_KEY_ID: 'c',
  RAZORPAY_KEY_SECRET: 'd',
  RAZORPAY_WEBHOOK_SECRET: 'e',
  SUPABASE_URL: 'https://fake.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'f',
};
const production = { ...base, NODE_ENV: 'production' };

describe('validateEnv', () => {
  let warn: jest.SpyInstance;
  beforeEach(() => {
    warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
  });
  afterEach(() => jest.restoreAllMocks());

  it.each([
    undefined,
    'http://localhost:1122',
    'http://127.0.0.1:1122',
    'http://[::1]:1122',
  ])('never builds production email links from %s', (WEB_URL) => {
    const env = validateEnv({ ...production, WEB_URL });
    expect(env.WEB_URL).toBe('https://www.thenurturemoms.com');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('WEB_URL'));
  });

  it('keeps a real production address, without its trailing slash', () => {
    const env = validateEnv({
      ...production,
      WEB_URL: 'https://staging.example.com/',
    });
    expect(env.WEB_URL).toBe('https://staging.example.com');
    expect(warn).not.toHaveBeenCalled();
  });

  it('leaves localhost alone in development', () => {
    const env = validateEnv({ ...base, WEB_URL: 'http://localhost:1122' });
    expect(env.WEB_URL).toBe('http://localhost:1122');
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns when production would send from the Resend test sender', () => {
    const live = {
      ...production,
      WEB_URL: 'https://www.thenurturemoms.com',
      RESEND_API_KEY: 'key',
    };
    validateEnv({ ...live, MAIL_FROM_EMAIL: 'team@example.com' });
    expect(warn).not.toHaveBeenCalled();
    validateEnv(live);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('MAIL_FROM_EMAIL'),
    );
  });
});
