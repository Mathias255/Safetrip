import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="st-empty-state">
      <div class="st-empty-icon" aria-hidden="true">
        <svg *ngIf="icon === 'trips'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
        </svg>
        <svg *ngIf="icon === 'search'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="7"/>
          <path d="m20 20-3.5-3.5"/>
        </svg>
        <svg *ngIf="icon === 'logs'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 3 4 7v6c0 5 3.4 8.7 8 10 4.6-1.3 8-5 8-10V7l-8-4z"/>
          <path d="m9.5 12.5 1.8 1.8 3.7-3.8"/>
        </svg>
        <svg *ngIf="icon === 'sessions'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="4" width="18" height="12" rx="2"/>
          <path d="M8 20h8M12 16v4"/>
        </svg>
      </div>
      <p class="st-empty-title">{{ message }}</p>
      <p *ngIf="suggestion" class="st-empty-suggestion">{{ suggestion }}</p>
      <div class="st-empty-actions">
        <ng-content></ng-content>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      grid-column: 1 / -1;
    }
    .st-empty-state {
      display: grid;
      justify-items: center;
      gap: 8px;
      border: 1px dashed var(--color-border-input);
      border-radius: var(--radius-md);
      background: var(--color-surface-subtle);
      padding: var(--space-6) var(--space-4);
      text-align: center;
      color: var(--color-text-muted);
    }
    .st-empty-icon {
      display: grid;
      place-items: center;
      width: 42px;
      height: 42px;
      border-radius: var(--radius-full);
      background: var(--color-surface-lime-soft);
      color: var(--color-accent-text);
    }
    .st-empty-icon svg {
      width: 21px;
      height: 21px;
    }
    .st-empty-title {
      margin: 0;
      font-size: var(--text-base);
      font-weight: 600;
      color: var(--color-text);
    }
    .st-empty-suggestion {
      margin: 0;
      font-size: var(--text-xs);
      color: var(--color-text-muted);
    }
    .st-empty-actions:empty {
      display: none;
    }
  `]
})
export class EmptyStateComponent {
  @Input() icon: 'trips' | 'search' | 'logs' | 'sessions' = 'trips';
  @Input() message = '';
  @Input() suggestion = '';
}
