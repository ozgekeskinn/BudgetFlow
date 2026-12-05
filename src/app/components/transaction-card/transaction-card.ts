import { Component, input } from '@angular/core';
import { Transaction } from '../../models/transaction.model';

@Component({
  imports: [],
  selector: 'app-transaction-card',
  styleUrl: './transaction-card.css',
  templateUrl: './transaction-card.html',
})
export class TransactionCard {
  readonly transaction = input.required<Transaction>();
}
