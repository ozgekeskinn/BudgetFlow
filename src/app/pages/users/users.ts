import { Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-users',
  styleUrl: './users.css',
  templateUrl: './users.html',
})
export class Users {
  pageTitle: string = 'API Kullanıcıları';
  pageDescription: string = 'API üzerinden alınan kullanıcı verilerini görüntüle.';
}
