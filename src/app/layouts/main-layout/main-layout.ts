import { Component } from '@angular/core';
import { Sidebar } from '../../components/sidebar/sidebar';
import { Dashboard } from '../../pages/dashboard/dashboard';
import { Header } from '../../components/header/header';

@Component({
  imports: [Sidebar, Dashboard, Header],
  selector: 'app-main-layout',
  styleUrl: './main-layout.css',
  templateUrl: './main-layout.html',
})
export class MainLayout {}
