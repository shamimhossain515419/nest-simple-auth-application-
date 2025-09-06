// interfaces/jwt-payload.interface.ts
export interface JwtPayload {
  sub: number; // user ID
  email: string; // user email
  iat?: number; // issued at
  exp?: number; // expiration
}
