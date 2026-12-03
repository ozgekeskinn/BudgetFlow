import { Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-settings',
  styleUrl: './settings.css',
  templateUrl: './settings.html',
})
export class Settings {
  pageTitle: string = 'Ayarlar';
  pageDescription: string = 'Uygulama ve kullanıcı tercihlerini yönet.';
}
