import { Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-header',
  styleUrl: './header.css',
  templateUrl: './header.html',
})
export class Header {
  appName: string = 'BudgetFlow';
  appDescription: string = '	Kişisel Finans Yönetimi';
  userName: string = 'Misafir';
}
