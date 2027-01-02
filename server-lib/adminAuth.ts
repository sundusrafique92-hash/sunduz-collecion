import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface AdminUser {
  email: string;
  role: 'admin';
}

export interface AdminAuthResult {
  status: number;
  body: Record<string, unknown>;
}

interface StoredAdminCredential {
  email: string;
  salt: string;
  hash: string;
  createdAt: string;
}

interface SessionPayload {
  sub: string;
  role: 'admin';
  jti: string;
  exp: number;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const CREDENTIAL_FILE = path.join(DATA_DIR, 'admin-auth.json');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_FAILURES = 10;

// In-memory fallback secret when ADMIN_SESSION_SECRET is unset (never hardcoded).
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');
const revokedTokens = new Set<string>();
const failedLoginAttempts = new Map<string, { count: number; resetAt: number }>();

function getSessionSecret(): string {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_SECRET;
}

function getEnvAdminPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() ?? '';
}

function getEnvAdminEmail(): string {
  return (process.env.ADMIN_EMAIL?.trim() ?? '').toLowerCase();
}

function isReadOnlyEnv(): boolean {
  return Boolean(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function verifyPasswordHash(password: string, salt: string, expectedHash: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function verifyPlainSecret(provided: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(provided).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function readStoredCredential(): StoredAdminCredential | null {
  if (isReadOnlyEnv()) return null;
  try {
    if (!fs.existsSync(CREDENTIAL_FILE)) return null;
    const raw = fs.readFileSync(CREDENTIAL_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredAdminCredential>;
    if (
      typeof parsed.email === 'string' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string'
    ) {
      return {
        email: parsed.email.toLowerCase(),
        salt: parsed.salt,
        hash: parsed.hash,
        createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredCredentialAtomic(cred: StoredAdminCredential): boolean {
  if (isReadOnlyEnv()) return false;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const flag = 'wx';
    const fd = fs.openSync(CREDENTIAL_FILE, flag, 0o600);
    try {
      fs.writeFileSync(fd, JSON.stringify(cred, null, 2), 'utf8');
    } finally {
      fs.closeSync(fd);
    }
    return true;
  } catch {
    return false;
  }
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlDecode(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64').toString('utf8');
}

function signToken(payload: SessionPayload): string {
  const body = base64UrlEncode(JSON.stringify(payload));
  const sig = base64UrlEncode(
    crypto.createHmac('sha256', getSessionSecret()).update(body).digest(),
  );
  return `${body}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', getSessionSecret()).update(body).digest(),
  );
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const payload = JSON.parse(base64UrlDecode(body)) as Partial<SessionPayload>;
    if (
      typeof payload.sub !== 'string' ||
      payload.role !== 'admin' ||
      typeof payload.jti !== 'string' ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }
    if (Date.now() > payload.exp) return null;
    if (revokedTokens.has(payload.jti)) return null;
    return {
      sub: payload.sub,
      role: 'admin',
      jti: payload.jti,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}

export function extractBearerToken(authHeader?: string | null): string | null {
  if (!authHeader || typeof authHeader !== 'string') return null;
  const trimmed = authHeader.trim();
  if (!trimmed.toLowerCase().startsWith('bearer ')) return null;
  const token = trimmed.slice(7).trim();
  return token || null;
}

export function verifyAdminAuthorization(authHeader?: string | null): AdminUser | null {
  const token = extractBearerToken(authHeader);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload) return null;
  return { email: payload.sub, role: 'admin' };
}

function checkRateLimit(clientKey: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const entry = failedLoginAttempts.get(clientKey);
  if (!entry || now > entry.resetAt) {
    return { allowed: true };
  }
  if (entry.count >= RATE_LIMIT_MAX_FAILURES) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  return { allowed: true };
}

function recordFailedAttempt(clientKey: string): void {
  const now = Date.now();
  const entry = failedLoginAttempts.get(clientKey);
  if (!entry || now > entry.resetAt) {
    failedLoginAttempts.set(clientKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearFailedAttempts(clientKey: string): void {
  failedLoginAttempts.delete(clientKey);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function getAdminAuthStatus(): AdminAuthResult {
  const hasEnvPassword = Boolean(getEnvAdminPassword());
  const stored = hasEnvPassword ? null : readStoredCredential();
  const configured = hasEnvPassword || Boolean(stored);
  const envRequired = !configured && isReadOnlyEnv();

  return {
    status: 200,
    body: {
      configured,
      setupRequired: !configured && !envRequired,
      envRequired,
      mode: hasEnvPassword ? 'env' : stored ? 'claimed' : 'unconfigured',
    },
  };
}

export function handleAdminSetup(rawBody: unknown): AdminAuthResult {
  if (getEnvAdminPassword()) {
    return {
      status: 409,
      body: { error: 'Admin account is already configured via server environment variables.' },
    };
  }
  if (isReadOnlyEnv()) {
    return {
      status: 503,
      body: {
        error:
          'First-run setup is disabled in serverless hosting. Set ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_SESSION_SECRET in Netlify Site Environment Variables.',
      },
    };
  }
  if (readStoredCredential()) {
    return {
      status: 409,
      body: { error: 'An administrator account has already been claimed. Please sign in.' },
    };
  }

  const body = (rawBody ?? {}) as Record<string, unknown>;
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!isValidEmail(email)) {
    return { status: 400, body: { error: 'Please enter a valid administrator email address.' } };
  }
  if (password.length < 8) {
    return {
      status: 400,
      body: { error: 'Administrator password must be at least 8 characters long.' },
    };
  }

  const { salt, hash } = hashPassword(password);
  const saved = writeStoredCredentialAtomic({
    email,
    salt,
    hash,
    createdAt: new Date().toISOString(),
  });

  if (!saved) {
    return {
      status: 409,
      body: { error: 'Unable to claim admin account because one already exists or storage is read-only.' },
    };
  }

  const exp = Date.now() + SESSION_TTL_MS;
  const token = signToken({
    sub: email,
    role: 'admin',
    jti: crypto.randomUUID(),
    exp,
  });

  return {
    status: 201,
    body: {
      token,
      admin: { email, role: 'admin' },
      expiresAt: new Date(exp).toISOString(),
    },
  };
}

export function handleAdminLogin(rawBody: unknown, clientKey: string): AdminAuthResult {
  const limit = checkRateLimit(clientKey);
  if (!limit.allowed) {
    return {
      status: 429,
      body: {
        error: `Too many failed sign-in attempts. Please wait ${limit.retryAfterSec} seconds and try again.`,
      },
    };
  }

  const body = (rawBody ?? {}) as Record<string, unknown>;
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!isValidEmail(email) || !password) {
    return { status: 400, body: { error: 'Please enter both your email address and password.' } };
  }

  const envPassword = getEnvAdminPassword();
  const envEmail = getEnvAdminEmail();

  if (envPassword) {
    const emailMatches = !envEmail || verifyPlainSecret(email, envEmail);
    const passwordMatches = verifyPlainSecret(password, envPassword);
    if (!emailMatches || !passwordMatches) {
      recordFailedAttempt(clientKey);
      return { status: 401, body: { error: 'Invalid administrator email or password.' } };
    }

    clearFailedAttempts(clientKey);
    const exp = Date.now() + SESSION_TTL_MS;
    const token = signToken({
      sub: email,
      role: 'admin',
      jti: crypto.randomUUID(),
      exp,
    });

    return {
      status: 200,
      body: {
        token,
        admin: { email, role: 'admin' },
        expiresAt: new Date(exp).toISOString(),
      },
    };
  }

  const stored = readStoredCredential();
  if (!stored) {
    return {
      status: 503,
      body: {
        error: isReadOnlyEnv()
          ? 'Administrator credentials are not configured. Set ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_SESSION_SECRET in Netlify Environment Variables.'
          : 'No administrator account exists yet. Please complete first-run admin setup.',
      },
    };
  }

  const emailMatches = verifyPlainSecret(email, stored.email);
  const passwordMatches = verifyPasswordHash(password, stored.salt, stored.hash);
  if (!emailMatches || !passwordMatches) {
    recordFailedAttempt(clientKey);
    return { status: 401, body: { error: 'Invalid administrator email or password.' } };
  }

  clearFailedAttempts(clientKey);
  const exp = Date.now() + SESSION_TTL_MS;
  const token = signToken({
    sub: stored.email,
    role: 'admin',
    jti: crypto.randomUUID(),
    exp,
  });

  return {
    status: 200,
    body: {
      token,
      admin: { email: stored.email, role: 'admin' },
      expiresAt: new Date(exp).toISOString(),
    },
  };
}

export function handleAdminMe(authHeader?: string | null): AdminAuthResult {
  const admin = verifyAdminAuthorization(authHeader);
  if (!admin) {
    return {
      status: 401,
      body: { error: 'Administrator authentication required.' },
    };
  }
  return {
    status: 200,
    body: { authenticated: true, admin },
  };
}

export function handleAdminLogout(authHeader?: string | null): AdminAuthResult {
  const token = extractBearerToken(authHeader);
  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      revokedTokens.add(payload.jti);
    }
  }
  return {
    status: 200,
    body: { ok: true },
  };
}

export function handleAdminVerifyAction(authHeader?: string | null): AdminAuthResult {
  const admin = verifyAdminAuthorization(authHeader);
  if (!admin) {
    return {
      status: 401,
      body: { error: 'Unauthorized. Please sign in again as administrator.' },
    };
  }
  return {
    status: 200,
    body: { authorized: true, admin },
  };
}
