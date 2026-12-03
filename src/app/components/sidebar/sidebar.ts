import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface MenuItem {
  id: number;
  label: string;
  path: string;
}

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-sidebar',
  styleUrl: './sidebar.css',
  templateUrl: './sidebar.html',
})
export class Sidebar {
  menuTitle: string = 'MENÜ';
  menuItems: MenuItem[] = [
    { id: 1, label: 'Dashboard', path: '/dashboard' },
    { id: 2, label: 'İşlemlerim', path: '/transactions' },
    { id: 3, label: 'İşlem Ekle', path: '/transactions/add' },
    { id: 4, label: 'Bütçelerim', path: '/budgets' },
    { id: 5, label: 'Finansal Hedefler', path: '/goals' },
    { id: 6, label: 'API Kullanıcıları', path: '/users' },
    { id: 7, label: 'Ayarlar', path: '/settings' },
  ];
  appVersion: string = 'v1.0';
}
