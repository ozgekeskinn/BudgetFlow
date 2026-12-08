import { Component, input, output } from '@angular/core';
import { type Transaction } from '../../models/transaction.model';

@Component({
  imports: [],
  selector: 'app-transaction-card',
  styleUrl: './transaction-card.css',
  templateUrl: './transaction-card.html',
})
export class TransactionCard {
  readonly transaction = input.required<Transaction>();

  readonly editRequested = output<number>();
  readonly deleteRequested = output<number>();

  onEdit(): void {
    this.editRequested.emit(this.transaction().id);
  }

  onDelete(): void {
    this.deleteRequested.emit(this.transaction().id);
  }
}
