import { Component, input, output } from '@angular/core';
import { type Transaction } from '../../models/transaction.model';

import { TryFormatPipe } from '../../pipes/try-format-pipe';
import { CategoryPipe } from '../../pipes/category-pipe';

import { DatePipe } from '@angular/common';

@Component({
  imports: [TryFormatPipe, CategoryPipe, DatePipe],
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
