import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { ApiErrorResponse, ApiSuccessResponse, AuthTokens } from '@vybe/shared';
import { useAuthStore } from '../store/auth.store';

function resolveApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) return configured.replace(/\/$/, '');

  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    return `http://${host}:4000/api/v1`;
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:4000/api/v1';
  }
  return 'http://localhost:4000/api/v1';
}

export const API_BASE_URL = resolveApiBaseUrl();

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Record<string, string[]>;

  constructor(status: number, code: string, message: string, details?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let refreshPromise: Promise<AuthTokens | null> | null = null;

export async function refreshSessionTokens(): Promise<AuthTokens | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refreshToken = useAuthStore.getState().refreshToken;
    if (!refreshToken) return null;

    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        await useAuthStore.getState().clearSession();
        return null;
      }

      const json = (await response.json()) as ApiSuccessResponse<{ tokens: AuthTokens }>;
      await useAuthStore.getState().updateTokens(json.data.tokens);
      return json.data.tokens;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  authenticated?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, authenticated = false } = options;

  const execute = async (tokenOverride?: string | null) => {
    const token = tokenOverride ?? useAuthStore.getState().accessToken;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (authenticated && token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  };

  let response: Response;
  try {
    response = await execute();
  } catch {
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      'Unable to reach VYBE servers. Check your connection and try again.',
    );
  }

  if (response.status === 401 && authenticated) {
    const nextTokens = await refreshSessionTokens();
    if (nextTokens?.accessToken) {
      response = await execute(nextTokens.accessToken);
    }
  }

  const payload = (await response.json().catch(() => null)) as
    | ApiSuccessResponse<T>
    | ApiErrorResponse
    | null;

  if (!response.ok || !payload || !payload.success) {
    const errorObj = payload && !payload.success ? payload.error : undefined;
    throw new ApiClientError(
      response.status,
      errorObj?.code || 'REQUEST_FAILED',
      errorObj?.message || 'Something went wrong. Please try again.',
      errorObj?.details,
    );
  }

  return payload.data;
}
