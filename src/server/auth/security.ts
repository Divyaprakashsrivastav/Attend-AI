import { createHash, randomBytes } from "crypto";

import bcrypt from "bcryptjs";
import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";

import { serverConfig } from "@/server/config";

export function hashPassword(plainPassword: string): string {
  return bcrypt.hashSync(plainPassword, bcrypt.genSaltSync());
}

export function verifyPassword(
  plainPassword: string,
  hashedPassword: string,
): boolean {
  return bcrypt.compareSync(plainPassword, hashedPassword);
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function generateOpaqueToken(): string {
  return randomBytes(32).toString("base64url");
}

export interface AccessTokenClaims {
  email?: string;
  roles?: string[];
  institution_id?: string;
  [key: string]: unknown;
}

export function createAccessToken(
  subject: string,
  extraClaims?: AccessTokenClaims,
  expiresMinutes = serverConfig.jwtAccessExpireMinutes,
): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: JwtPayload = {
    sub: subject,
    exp: now + expiresMinutes * 60,
    iat: now,
    type: "access",
    ...extraClaims,
  };

  return jwt.sign(payload, serverConfig.jwtSecret, {
    algorithm: serverConfig.jwtAlgorithm,
  } satisfies SignOptions);
}

export function createRefreshTokenJwt(
  subject: string,
  jti?: string,
  expiresDays = serverConfig.jwtRefreshExpireDays,
): [string, string, Date] {
  const now = Math.floor(Date.now() / 1000);
  const tokenJti = jti ?? uuidv4();
  const expiresAt = new Date(Date.now() + expiresDays * 24 * 60 * 60 * 1000);
  const payload: JwtPayload = {
    sub: subject,
    exp: Math.floor(expiresAt.getTime() / 1000),
    iat: now,
    type: "refresh",
    jti: tokenJti,
  };

  const token = jwt.sign(payload, serverConfig.jwtSecret, {
    algorithm: serverConfig.jwtAlgorithm,
  } satisfies SignOptions);

  return [token, tokenJti, expiresAt];
}

export function decodeToken(token: string): JwtPayload {
  return jwt.verify(token, serverConfig.jwtSecret, {
    algorithms: [serverConfig.jwtAlgorithm],
  }) as JwtPayload;
}
