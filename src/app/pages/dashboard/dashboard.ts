import { Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard {
  pageTitle: string = 'Dashboard';
  pageDescription: string = 'Finansal durumunu tek bir ekrandan takip et.';
}
