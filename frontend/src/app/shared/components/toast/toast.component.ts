import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ButtonComponent } from '../button/button.component';

export type ToastVariant = 'success' | 'error' | 'warning';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule, ButtonComponent],
  template: `
    <div
      *ngIf="message"
      class="st-toast"
      [ngClass]="'st-toast-' + variant + (floating ? ' st-toast-floating' : '') + (position === 'bottom' ? ' st-toast-bottom' : '')"
      [attr.role]="variant === 'error' ? 'alert' : variant === 'warning' ? 'alertdialog' : 'status'"
      [attr.aria-live]="variant === 'error' ? 'assertive' : 'polite'"
      [attr.aria-label]="ariaLabel || null"
    >
      <span class="st-toast-text">{{ message }}</span>
      <app-button
        *ngIf="actionLabel"
        variant="outline"
        size="sm"
        (pressed)="action.emit()"
      >
        {{ actionLabel }}
      </app-button>
      <button
        *ngIf="dismissible"
        type="button"
        class="st-toast-close"
        [attr.aria-label]="closeAriaLabel"
        (click)="dismissed.emit()"
      >
        ×
      </button>
    </div>
  `,
  styles: [`
    .st-toast {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      padding: 13px 15px;
      border-radius: var(--radius-md);
      font-size: var(--text-base);
      line-height: 1.45;
    }
    .st-toast-floating {
      position: fixed;
      right: 22px;
      top: 82px;
      z-index: 140;
      max-width: min(500px, calc(100vw - 24px));
      box-shadow: var(--shadow-md);
    }
    .st-toast-bottom {
      top: auto;
      bottom: 22px;
      z-index: 110;
    }
    .st-toast-success {
      border: 1px solid var(--color-success-border);
      background: var(--color-success-bg);
      color: var(--color-success);
    }
    .st-toast-error {
      border: 1px solid var(--color-danger-border);
      background: var(--color-danger-bg);
      color: var(--color-danger);
      margin-bottom: var(--space-4);
    }
    .st-toast-warning {
      border: 1px solid var(--color-border-notice);
      background: var(--color-surface);
      color: var(--color-text);
    }
    .st-toast-text {
      min-width: 0;
      flex: 1;
    }
    .st-toast-close {
      display: grid;
      place-items: center;
      flex: none;
      width: 26px;
      height: 26px;
      border: 0;
      border-radius: var(--radius-full);
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 18px;
      line-height: 1;
      cursor: pointer;
    }
    .st-toast-close:hover {
      background: rgba(25, 61, 52, 0.1);
    }
    @media (max-width: 560px) {
      .st-toast-floating {
        left: 12px;
        right: 12px;
        top: auto;
        bottom: 14px;
        max-width: none;
      }
      .st-toast-bottom {
        top: auto;
        bottom: 14px;
        flex-wrap: wrap;
      }
    }
  `]
})
export class ToastComponent {
  @Input() message = '';
  @Input() variant: ToastVariant = 'success';
  @Input() floating = false;
  @Input() position: 'top' | 'bottom' = 'top';
  @Input() dismissible = true;
  @Input() actionLabel = '';
  @Input() ariaLabel = '';
  @Input() closeAriaLabel = 'Cerrar aviso';
  @Output() dismissed = new EventEmitter<void>();
  @Output() action = new EventEmitter<void>();
}
