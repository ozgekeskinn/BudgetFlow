import { PasswordCredential } from './password-credential.model';

export interface AppUser {
  readonly id: string;
  name: string;
  email: string;
  credential: PasswordCredential;
  readonly createdAt: string;
}
