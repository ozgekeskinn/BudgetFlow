import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  appName: string = 'BudgetFlow';
  pageTitle: string = 'Hoş Geldin';
  pageDescription: string = 'Finansal geleceğini kontrol altına al.';
}
