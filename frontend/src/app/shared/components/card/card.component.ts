import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

export type CardVariant = 'panel' | 'metric' | 'incident' | 'subtle';

@Component({
  selector: 'app-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="st-card" [ngClass]="'st-card-' + variant">
      <ng-content></ng-content>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
    .st-card {
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-lg);
      padding: var(--space-6);
      box-shadow: var(--shadow-sm);
    }
    .st-card-panel {
      padding: var(--space-7);
      box-shadow: var(--shadow-md);
    }
    .st-card-metric {
      border-radius: var(--radius-md);
      padding: 17px 19px;
      display: grid;
      gap: 6px;
    }
    .st-card-incident {
      border-radius: var(--radius-md);
      padding: var(--space-5);
      height: 100%;
    }
    .st-card-subtle {
      background: var(--color-surface-subtle);
      border-radius: var(--radius-md);
      padding: var(--space-4);
      box-shadow: none;
    }
    @media (max-width: 540px) {
      .st-card-panel {
        padding: var(--space-5);
      }
    }
  `]
})
export class CardComponent {
  @Input() variant: CardVariant = 'panel';
}
