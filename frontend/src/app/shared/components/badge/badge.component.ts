import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

export type BadgeVariant = 'baja' | 'media' | 'alta' | 'critica' | 'safe' | 'session' | 'neutral';

@Component({
  selector: 'app-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="st-badge" [ngClass]="'st-badge-' + variant" [attr.aria-label]="ariaLabel || null">
      <span *ngIf="dot" class="st-badge-dot" aria-hidden="true"></span>
      <ng-content></ng-content>
    </span>
  `,
  styles: [`
    :host {
      display: inline-flex;
      width: max-content;
    }
    .st-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      width: max-content;
      border-radius: var(--radius-pill);
      padding: 4px 10px;
      font-size: var(--text-2xs);
      font-weight: 750;
      line-height: 1.25;
      white-space: nowrap;
    }
    .st-badge-dot {
      width: 6px;
      height: 6px;
      border-radius: var(--radius-full);
      background: currentColor;
    }
    .st-badge-baja {
      background: var(--color-sev-baja-bg);
      color: var(--color-sev-baja-text);
    }
    .st-badge-media {
      background: var(--color-sev-media-bg);
      color: var(--color-sev-media-text);
    }
    .st-badge-alta {
      background: var(--color-sev-alta-bg);
      color: var(--color-sev-alta-text);
    }
    .st-badge-critica {
      background: var(--color-sev-critica-bg);
      color: var(--color-sev-critica-text);
    }
    .st-badge-safe {
      background: var(--color-surface-tint);
      color: var(--color-success);
      padding: 7px 12px;
    }
    .st-badge-session {
      background: var(--color-surface-lime-soft);
      color: var(--color-accent-text);
      padding: 3px 8px;
    }
    .st-badge-neutral {
      background: var(--color-surface-subtle);
      color: var(--color-text-secondary);
      border: 1px solid var(--color-border);
    }
  `]
})
export class BadgeComponent {
  @Input() variant: BadgeVariant = 'neutral';
  @Input() dot = false;
  @Input() ariaLabel = '';
}
