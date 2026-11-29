import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import {
  BACKEND_API_BASE_URL
} from '../../shared/infrastructure/api/api.config';

import {
  Account,
  SignInResult
} from '../domain/model/account.entity';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly http = inject(HttpClient);

  private readonly baseUrl =
    `${BACKEND_API_BASE_URL}/auth`;

  private readonly tokenKey =
    'ecotrack.accessToken';

  private readonly organizationKey =
    'ecotrack.currentOrganizationId';

  private readonly invitationKey =
    'ecotrack.pendingInvitation';

  private readonly accountSignal =
    signal<Account | null>(null);

  readonly account =
    this.accountSignal.asReadonly();

  getToken(): string | null {
    return sessionStorage.getItem(this.tokenKey);
  }

  async signUp(
    fullName: string,
    email: string,
    password: string
  ): Promise<Account> {

    return firstValueFrom(
      this.http.post<Account>(
        `${this.baseUrl}/sign-up`,
        { fullName, email, password }
      )
    );
  }

  async signIn(
    email: string,
    password: string
  ): Promise<Account> {

    const result = await firstValueFrom(
      this.http.post<SignInResult>(
        `${this.baseUrl}/sign-in`,
        { email, password }
      )
    );

    sessionStorage.setItem(
      this.tokenKey,
      result.accessToken
    );

    this.setAccount(result.user);

    return result.user;
  }

  async refresh(): Promise<Account | null> {

    if (!this.getToken()) {
      this.clearSession();
      return null;
    }

    try {

      const account = await firstValueFrom(
        this.http.get<Account>(
          `${this.baseUrl}/me`
        )
      );

      this.setAccount(account);

      return account;

    } catch {
      this.clearSession();
      return null;
    }
  }

  async signOut(): Promise<void> {

    try {

      if (this.getToken()) {
        await firstValueFrom(
          this.http.post<void>(
            `${this.baseUrl}/sign-out`,
            {}
          )
        );
      }

    } finally {

      this.clearSession();

      sessionStorage.removeItem(
        this.invitationKey
      );
    }
  }

  async forgotPassword(
    email: string
  ): Promise<void> {

    await firstValueFrom(
      this.http.post<void>(
        `${this.baseUrl}/forgot-password`,
        { email }
      )
    );
  }

  async resetPassword(
    token: string,
    newPassword: string
  ): Promise<void> {

    await firstValueFrom(
      this.http.post<void>(
        `${this.baseUrl}/reset-password`,
        { token, newPassword }
      )
    );

    this.clearSession();
  }

  async acceptInvitation(
    token: string
  ): Promise<Account> {

    const account = await firstValueFrom(
      this.http.post<Account>(
        `${BACKEND_API_BASE_URL}/iam/invitations/accept`,
        { token }
      )
    );

    this.setAccount(account);

    sessionStorage.removeItem(
      this.invitationKey
    );

    return account;
  }

  rememberInvitation(token: string): void {

    if (/^[A-Za-z0-9_-]{43}$/.test(token)) {
      sessionStorage.setItem(
        this.invitationKey,
        token
      );
    }
  }

  getInvitation(): string | null {

    return sessionStorage.getItem(
      this.invitationKey
    );
  }

  clearInvitation(): void {

    sessionStorage.removeItem(
      this.invitationKey
    );
  }

  private setAccount(account: Account): void {

    this.accountSignal.set(account);

    if (account.organizationId !== null) {

      localStorage.setItem(
        this.organizationKey,
        String(account.organizationId)
      );

    } else {

      localStorage.removeItem(
        this.organizationKey
      );
    }
  }

  private clearSession(): void {

    sessionStorage.removeItem(
      this.tokenKey
    );

    localStorage.removeItem(
      this.organizationKey
    );

    this.accountSignal.set(null);
  }
}