import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface MenuItem {
  id: number;
  label: string;
  path: string;
  iconPath: string;
}

interface MenuGroup {
  id: string;
  title: string;
  items: MenuItem[];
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
    {
      id: 1,
      label: 'Dashboard',
      path: '/dashboard',
      iconPath: 'M3 3h7v9H3z M14 3h7v5h-7z M14 12h7v9h-7z M3 16h7v5H3z',
    },
    {
      id: 2,
      label: 'İşlemlerim',
      path: '/transactions',
      iconPath: 'M3 7h17 M16 3l4 4-4 4 M21 17H4 M8 13l-4 4 4 4',
    },
    {
      id: 3,
      label: 'İşlem Ekle',
      path: '/transactions/add',
      iconPath: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 8v8 M8 12h8',
    },
    {
      id: 4,
      label: 'Bütçelerim',
      path: '/budgets',
      iconPath:
        'M20 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6 M22 12h-5a2 2 0 0 0 0 4h5 M17 14h.01',
    },
    {
      id: 5,
      label: 'Finansal Hedefler',
      path: '/goals',
      iconPath:
        'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    },
    {
      id: 6,
      label: 'API Kullanıcıları',
      path: '/users',
      iconPath:
        'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M22 21v-2a4 4 0 0 0-3-3.87 M17 3.13a4 4 0 0 1 0 7.75',
    },
    {
      id: 7,
      label: 'Ayarlar',
      path: '/settings',
      iconPath: 'M4 6h16 M4 12h16 M4 18h16 M8 4v4 M16 10v4 M10 16v4',
    },
  ];

  readonly menuGroups: MenuGroup[] = [
    { id: 'overview', title: 'Genel Bakış', items: this.menuItems.slice(0, 3) },
    { id: 'finance', title: 'Finans Yönetimi', items: this.menuItems.slice(3, 5) },
    { id: 'system', title: 'Sistem', items: this.menuItems.slice(5) },
  ];

  appVersion: string = 'v1.0';

  readonly isMenuOpen = input(false);
  readonly menuClosed = output<void>();

  closeMenu(): void {
    this.menuClosed.emit();
  }

  onMenuEscape(event: Event): void {
    if (!this.isMenuOpen()) return;

    event.preventDefault();
    this.closeMenu();
  }
}
