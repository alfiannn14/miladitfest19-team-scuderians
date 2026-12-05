import { cookies } from 'next/headers';

const ACCESS_TOKEN_KEY = 'accessToken';
const REFRESH_TOKEN_KEY = 'refreshToken';

const isProd = process.env.NODE_ENV === 'production';

export const authCookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'lax' as const,
  path: '/',
} as const;

export async function getAccessTokenFromCookies(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(ACCESS_TOKEN_KEY)?.value ?? null;
}

export async function getRefreshTokenFromCookies(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(REFRESH_TOKEN_KEY)?.value ?? null;
}

export function setAuthCookies(
  response: Response,
  accessToken: string,
  refreshToken: string,
): Response {
  response.headers.append(
    'Set-Cookie',
    `${ACCESS_TOKEN_KEY}=${accessToken}; Max-Age=900; Path=/; HttpOnly; SameSite=Lax${
      isProd ? '; Secure' : ''
    }`,
  );
  response.headers.append(
    'Set-Cookie',
    `${REFRESH_TOKEN_KEY}=${refreshToken}; Max-Age=${7 * 24 * 60 * 60}; Path=/; HttpOnly; SameSite=Lax${
      isProd ? '; Secure' : ''
    }`,
  );
  return response;
}

export function clearAuthCookies(response: Response): Response {
  response.headers.append(
    'Set-Cookie',
    `${ACCESS_TOKEN_KEY}=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax${
      isProd ? '; Secure' : ''
    }`,
  );
  response.headers.append(
    'Set-Cookie',
    `${REFRESH_TOKEN_KEY}=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax${
      isProd ? '; Secure' : ''
    }`,
  );
  return response;
}
