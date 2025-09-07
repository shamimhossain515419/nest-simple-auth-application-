// interfaces/jwt-payload.interface.ts
export interface JwtPayload {
  sub: number; // user ID
  email: string; // user email
  role?: string;
  first_name?: string;
  last_name?: string;
  iat?: number; // issued at
  exp?: number; // expiration
}
