import { Component, inject, signal, OnInit, DestroyRef } from '@angular/core';

import { UserService } from '../../services/user-service';
import type { User } from '../../models/user.model';

import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  imports: [],
  selector: 'app-users',
  styleUrl: './users.css',
  templateUrl: './users.html',
})
export class Users implements OnInit {
  pageTitle: string = 'API Kullanıcıları';
  pageDescription: string = 'API üzerinden alınan kullanıcı verilerini görüntüle.';

  private readonly userService = inject(UserService);
  private readonly destroyRef = inject(DestroyRef);

  readonly users = signal<User[]>([]); // API'den gelen kullanıcılar
  readonly isLoading = signal<boolean>(false); // HTTP isteğinin devam edip etmediği
  readonly error = signal<string | null>(null); // HTTP isteği sırasında oluşan hata mesajı

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    if (this.isLoading()) return;
    this.isLoading.set(true);
    this.error.set(null);

    this.userService
      .getUsers()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isLoading.set(false);
        }),
      )
      .subscribe({
        next: (response) => {
          this.users.set(response);
        },
        error: (error) => {
          console.error(error);
          this.error.set('Kullanıcılar yüklenirken bir hata oluştu.');
        },
      });
  }
}
