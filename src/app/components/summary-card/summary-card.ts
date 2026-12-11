import { Component, input } from '@angular/core';
import { LucideDynamicIcon } from '@lucide/angular';
import type { LucideIcon } from '@lucide/angular';

export type SummaryCardColor = 'blue' | 'green' | 'red' | 'purple' | 'orange';

@Component({
  imports: [LucideDynamicIcon],
  selector: 'app-summary-card',
  styleUrl: './summary-card.css',
  templateUrl: './summary-card.html',
})
export class SummaryCard {
  readonly title = input.required<string>();
  readonly value = input.required<string | number>();
  readonly icon = input.required<LucideIcon>();
  readonly color = input<SummaryCardColor>('blue');
  readonly description = input<string>('');
}
