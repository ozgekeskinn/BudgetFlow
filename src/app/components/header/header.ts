import { Component, ElementRef, input, output, viewChild } from '@angular/core';
import { LucideMenu } from '@lucide/angular';

@Component({
  imports: [LucideMenu],
  selector: 'app-header',
  styleUrl: './header.css',
  templateUrl: './header.html',
})
export class Header {
  appName: string = 'BudgetFlow';
  appDescription: string = '	Kişisel Finans Yönetimi';
  userName: string = 'Misafir';

  readonly isMenuOpen = input(false);
  readonly menuToggleRequested = output<void>();

  private readonly menuToggle = viewChild.required<ElementRef<HTMLButtonElement>>('menuToggle');

  onToggleMenu(): void {
    this.menuToggleRequested.emit();
  }

  focusMenuToggle(): void {
    this.menuToggle().nativeElement.focus();
  }
}
