import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import {
  BACKEND_API_BASE_URL
} from '../../shared/infrastructure/api/api.config';

import {
  Account,
  Role
} from '../domain/model/account.entity';

@Injectable({ providedIn: 'root' })
export class MembershipService {

  private readonly http = inject(HttpClient);

  private readonly baseUrl =
    `${BACKEND_API_BASE_URL}/iam`;

  getUsers(): Promise<Account[]> {

    return firstValueFrom(
      this.http.get<Account[]>(
        `${this.baseUrl}/users`
      )
    );
  }

  invite(
    email: string,
    role: Role
  ): Promise<void> {

    return firstValueFrom(
      this.http.post<void>(
        `${this.baseUrl}/invitations`,
        { email, role }
      )
    );
  }

  changeRole(
    userId: number,
    role: Role
  ): Promise<Account> {

    return firstValueFrom(
      this.http.patch<Account>(
        `${this.baseUrl}/users/${userId}/role`,
        { role }
      )
    );
  }
}