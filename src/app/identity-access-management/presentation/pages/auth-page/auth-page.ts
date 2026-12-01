import {
  Component,
  inject,
  OnInit,
  signal
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';

import {
  TranslatePipe
} from '@ngx-translate/core';

import {
  AuthService
} from '../../../application/auth.service';

import { PLANS, normalizePlan } from '../../../../organization-management/domain/model/plan';

type AuthMode =
  | 'sign-in'
  | 'sign-up'
  | 'forgot-password'
  | 'reset-password'
  | 'accept-invitation';

@Component({
  selector: 'app-auth-page',
  imports: [
    FormsModule,
    RouterLink,
    TranslatePipe
  ],
  templateUrl: './auth-page.html',
  styleUrl: './auth-page.css'
})
export class AuthPage implements OnInit {

  protected readonly auth = inject(AuthService);

  private readonly route =
    inject(ActivatedRoute);

  private readonly router =
    inject(Router);

  protected readonly mode =
    this.route.snapshot.data['mode'] as AuthMode;

  protected readonly busy = signal(false);

  protected readonly error = signal('');

  protected readonly message = signal('');

  protected fullName = '';
  protected email = '';
  protected password = '';
  protected confirmPassword = '';

  protected readonly plans = PLANS;
  protected selectedPlan = normalizePlan(this.route.snapshot.queryParamMap.get('plan'));

    protected readonly selectedSegment =
      ['exporting', 'industrial'].includes(
        this.route.snapshot.queryParamMap.get('segment') ?? ''
      )
      ? this.route.snapshot.queryParamMap.get('segment')
      : null;

    private token = '';

  async ngOnInit(): Promise<void> {

    const fragment =
      this.route.snapshot.fragment ?? '';

    const token =
      new URLSearchParams(fragment).get('token') ?? '';

    this.token = token;

    if (token && typeof window !== 'undefined') {

      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname
          + window.location.search
      );
    }

    if (this.mode === 'accept-invitation') {

      if (token) {
        this.auth.rememberInvitation(token);
      }

      this.token =
        this.auth.getInvitation() ?? '';

      if (!this.token) {
        this.error.set('iam.invalidToken');
        return;
      }

      await this.auth.refresh();
    }

    if (this.mode === 'reset-password' && !this.token) {
      this.error.set('iam.invalidToken');
    }
  }

  protected async submit(): Promise<void> {

    if (this.busy()) {
      return;
    }

    this.error.set('');
    this.message.set('');

    if (
      (this.mode === 'sign-up'
        || this.mode === 'reset-password')
      && this.password !== this.confirmPassword
    ) {
      this.error.set('iam.passwordMismatch');
      return;
    }

    this.busy.set(true);

    try {

      switch (this.mode) {

        case 'sign-up':

          await this.auth.signUp(
            this.fullName,
            this.email,
            this.password
          );

          await this.router.navigate(['/sign-in'], {
      queryParams: {
        plan: this.selectedPlan,
        segment: this.selectedSegment
      }
    });

          break;

        case 'sign-in': {

          const account = await this.auth.signIn(
            this.email,
            this.password
          );

          const destination =
            account.organizationId
              ? '/organization'
              : this.auth.getInvitation()
                ? '/accept-invitation'
                : '/register-organization';

          // Reload to discard any previous account state.
          const query = new URLSearchParams();
          if (destination === '/register-organization') {
            query.set('plan', this.selectedPlan);
            if (this.selectedSegment) query.set('segment', this.selectedSegment);
          }
          window.location.assign(destination + (query.size ? `?${query}` : ''));

          break;
        }

        case 'forgot-password':

          await this.auth.forgotPassword(
            this.email
          );

          this.message.set(
            'iam.recoveryRequested'
          );

          break;

        case 'reset-password':

          if (!this.token) {
            this.error.set('iam.invalidToken');
            return;
          }

          await this.auth.resetPassword(
            this.token,
            this.password
          );

          window.location.assign('/sign-in');

          break;

        case 'accept-invitation':

          if (!this.token) {
            this.error.set('iam.invalidToken');
            return;
          }

          if (!this.auth.account()) {

            await this.router.navigate([
              '/sign-in'
            ]);

            return;
          }

          await this.auth.acceptInvitation(
            this.token
          );

          window.location.assign('/organization');

          break;
      }

    } catch {

      this.error.set('iam.requestError');

    } finally {

      this.busy.set(false);
    }
  }

  protected cancelInvitation(): void {

    this.auth.clearInvitation();

    window.location.assign(
      this.auth.account()?.organizationId
        ? '/organization'
        : this.auth.account()
          ? '/register-organization'
          : '/sign-in'
    );
  }
}