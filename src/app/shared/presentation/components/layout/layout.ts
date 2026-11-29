import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AuthService } from '../../../../identity-access-management/application/auth.service';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import {
  MatSidenav,
  MatSidenavContainer,
  MatSidenavContent
} from '@angular/material/sidenav';

import { MatButton } from '@angular/material/button';

import { MatToolbar } from '@angular/material/toolbar';
import { MatNavList, MatListItem, MatListItemIcon, MatListItemTitle } from '@angular/material/list';
import { MatIcon } from '@angular/material/icon';

import { TranslatePipe } from '@ngx-translate/core';

import { Footer } from '../footer/footer';
import { LanguageSwitcher } from '../language-switcher/language-switcher';

@Component({
  selector: 'app-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,

    MatSidenavContainer,
    MatSidenav,
    MatSidenavContent,

    MatToolbar,
    MatNavList,
    MatListItem,
    MatListItemIcon,
    MatListItemTitle,
    MatIcon,

    MatButton,

    TranslatePipe,

    Footer,
    LanguageSwitcher
  ],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Layout {

  protected readonly auth =
    inject(AuthService);

  protected async logout(): Promise<void> {

    try {

      await this.auth.signOut();

    } catch {

      console.warn(
        'Server-side session revocation could not be confirmed'
      );

    } finally {

      window.location.assign('/sign-in');
    }
  }
}
