import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'tryFormat',
})
export class TryFormatPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    if (typeof value !== 'number' || !Number.isFinite(value)) return '—';

    const formattedValue: string = value.toLocaleString('tr-TR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    return `${formattedValue} ₺`;
  }
}
