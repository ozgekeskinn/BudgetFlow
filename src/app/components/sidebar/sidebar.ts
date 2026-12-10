import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import {
  LucideDynamicIcon,
  LucideLayoutDashboard,
  LucideArrowLeftRight,
  LucideCirclePlus,
  LucideWallet,
  LucideTarget,
  LucideUsers,
  LucideSettings,
  LucideChevronRight,
  LucideX,
} from '@lucide/angular';

import type { LucideIcon } from '@lucide/angular';

export interface MenuItem {
  id: number;
  label: string;
  path: string;
  icon: LucideIcon;
}

interface MenuGroup {
  id: string;
  title: string;
  items: MenuItem[];
}

@Component({
  imports: [RouterLink, RouterLinkActive, LucideDynamicIcon, LucideChevronRight, LucideX],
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
      icon: LucideLayoutDashboard,
    },
    {
      id: 2,
      label: 'İşlemlerim',
      path: '/transactions',
      icon: LucideArrowLeftRight,
    },
    {
      id: 3,
      label: 'İşlem Ekle',
      path: '/transactions/add',
      icon: LucideCirclePlus,
    },
    {
      id: 4,
      label: 'Bütçelerim',
      path: '/budgets',
      icon: LucideWallet,
    },
    {
      id: 5,
      label: 'Finansal Hedefler',
      path: '/goals',
      icon: LucideTarget,
    },
    {
      id: 6,
      label: 'API Kullanıcıları',
      path: '/users',
      icon: LucideUsers,
    },
    {
      id: 7,
      label: 'Ayarlar',
      path: '/settings',
      icon: LucideSettings,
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
