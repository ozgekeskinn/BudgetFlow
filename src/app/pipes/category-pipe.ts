import { Pipe, PipeTransform } from '@angular/core';
import type { TransactionCategory } from '../models/transaction.model';
import { CATEGORY_LABELS } from '../constants/category-labels';

@Pipe({
  name: 'category',
})
export class CategoryPipe implements PipeTransform {
  transform(value: TransactionCategory | null | undefined): string {
    if (value === null || value === undefined) return '—';

    return !Object.hasOwn(CATEGORY_LABELS, value) ? 'Bilinmeyen Kategori' : CATEGORY_LABELS[value];
  }
}
