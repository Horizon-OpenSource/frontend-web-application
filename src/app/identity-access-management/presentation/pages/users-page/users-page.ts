import {
  Component,
  inject,
  OnInit,
  signal
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';

import {
  MembershipService
} from '../../../application/membership.service';

import {
  Account,
  ASSIGNABLE_ROLES,
  Role
} from '../../../domain/model/account.entity';

@Component({
  selector: 'app-users-page',
  imports: [
    FormsModule,
    TranslatePipe
  ],
  templateUrl: './users-page.html',
  styleUrl: './users-page.css'
})
export class UsersPage implements OnInit {

  private readonly service =
    inject(MembershipService);

  protected readonly users =
    signal<Account[]>([]);

  protected readonly busy =
    signal(false);

  protected readonly error =
    signal('');

  protected readonly message =
    signal('');

  protected readonly roles =
    ASSIGNABLE_ROLES;

  protected email = '';

  protected selectedRole: Role =
    'ENVIRONMENTAL_ANALYST';

  async ngOnInit(): Promise<void> {

    await this.loadUsers();
  }

  protected async loadUsers(): Promise<void> {

    try {

      this.users.set(
        await this.service.getUsers()
      );

    } catch {

      this.error.set('iam.requestError');
    }
  }

  protected async invite(): Promise<void> {

    if (this.busy()) return;

    this.busy.set(true);
    this.error.set('');
    this.message.set('');

    try {

      await this.service.invite(
        this.email,
        this.selectedRole
      );

      this.email = '';

      this.message.set(
        'iam.invitationSent'
      );

    } catch {

      this.error.set(
        'iam.invitationError'
      );

    } finally {

      this.busy.set(false);
    }
  }

  protected async changeRole(
    user: Account,
    role: Role
  ): Promise<void> {

    if (this.busy() || user.role === role) {
      return;
    }

    this.busy.set(true);
    this.error.set('');
    this.message.set('');

    try {

      const updated =
        await this.service.changeRole(
          user.id,
          role
        );

      this.users.update(users =>
        users.map(item =>
          item.id === updated.id
            ? updated
            : item
        )
      );

      this.message.set(
        'iam.roleUpdated'
      );

    } catch {

      this.error.set('iam.requestError');

      await this.loadUsers();

    } finally {

      this.busy.set(false);
    }
  }
}