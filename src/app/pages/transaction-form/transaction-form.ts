import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  imports: [],
  selector: 'app-transaction-form',
  styleUrl: './transaction-form.css',
  templateUrl: './transaction-form.html',
})
export class TransactionForm {
  private route = inject(ActivatedRoute);
  transactionId: string | null = this.route.snapshot.paramMap.get('id');

  isEditMode: boolean = this.transactionId !== null;

  pageTitle: string = this.isEditMode ? 'İşlem Düzenle' : 'İşlem Ekle';

  pageDescription: string = this.isEditMode
    ? 'Mevcut gelir veya gider kaydını düzenle.'
    : 'Yeni bir gelir veya gider kaydı oluştur.';
}
