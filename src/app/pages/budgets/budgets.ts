import { Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-budgets',
  styleUrl: './budgets.css',
  templateUrl: './budgets.html',
})
export class Budgets {
  pageTitle: string = 'Bütçelerim';
  pageDescription: string = 'Aylık harcama limitlerini belirle ve takip et.';
}
