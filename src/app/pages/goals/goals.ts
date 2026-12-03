import { Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-goals',
  styleUrl: './goals.css',
  templateUrl: './goals.html',
})
export class Goals {
  pageTitle: string = 'Finansal Hedefler';
  pageDescription: string = 'Birikim hedeflerini oluştur ve ilerlemeni takip et.';
}
