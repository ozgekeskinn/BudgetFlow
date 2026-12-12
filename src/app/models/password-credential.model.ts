export type PasswordAlgorithm = 'PBKDF2';
export type PasswordHashAlgorithm = 'SHA-256';

export interface PasswordCredential {
  readonly hash: string;
  readonly salt: string;
  readonly algorithm: PasswordAlgorithm;
  readonly hashAlgorithm: PasswordHashAlgorithm;
  readonly iterations: number;
  readonly keyLength: number;
}
