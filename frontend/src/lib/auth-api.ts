import { apiFetch } from "@/lib/api-client";

export interface AuthUser {
  id: number;
  email: string;
  full_name: string;
  created_at: string;
  updated_at: string;
}

interface TokenResponse {
  access_token: string;
  token_type: string;
}

export function login(email: string, password: string): Promise<TokenResponse> {
  return apiFetch<TokenResponse>("/auth/login", {
    method: "POST",
    body: { email, password },
    skipAuth: true,
  });
}

export function register(
  fullName: string,
  email: string,
  password: string
): Promise<AuthUser> {
  return apiFetch<AuthUser>("/auth/register", {
    method: "POST",
    body: { full_name: fullName, email, password },
    skipAuth: true,
  });
}

export function fetchCurrentUser(token: string): Promise<AuthUser> {
  return apiFetch<AuthUser>("/auth/me", { token });
}
