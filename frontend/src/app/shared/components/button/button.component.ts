import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

export type ButtonVariant = 'primary' | 'outline' | 'danger' | 'danger-solid' | 'text';
export type ButtonSize = 'sm' | 'md';

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button
      [attr.type]="type"
      class="st-btn"
      [class]="'st-btn st-btn-' + variant + ' st-btn-' + size + (fullWidth ? ' st-btn-full' : '')"
      [disabled]="disabled || loading"
      [attr.aria-busy]="loading ? 'true' : null"
      [attr.aria-label]="ariaLabel || null"
      (click)="handleClick($event)"
    >
      <span *ngIf="loading" class="spinner" aria-hidden="true"></span>
      <ng-content></ng-content>
    </button>
  `,
  styles: [`
    :host {
      display: inline-flex;
    }
    :host(.full-width) {
      display: flex;
      width: 100%;
    }
    .st-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      border: 1px solid transparent;
      border-radius: var(--radius-sm);
      padding: 10px 15px;
      font: inherit;
      font-size: var(--text-sm);
      font-weight: 700;
      line-height: 1.2;
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    }
    .st-btn-sm {
      padding: 7px 11px;
      font-size: var(--text-xs);
    }
    .st-btn-full {
      width: 100%;
      min-height: var(--control-height);
    }
    .st-btn-primary {
      background: var(--color-primary);
      color: var(--color-primary-contrast);
    }
    .st-btn-primary:hover:not(:disabled) {
      background: var(--color-primary-hover);
    }
    .st-btn-outline {
      background: var(--color-surface);
      border-color: var(--color-border-input);
      color: var(--color-text-secondary);
    }
    .st-btn-outline:hover:not(:disabled) {
      background: var(--color-surface-hover);
      border-color: var(--color-accent-strong);
    }
    .st-btn-danger {
      background: var(--color-danger-bg);
      border-color: var(--color-danger-border);
      color: var(--color-danger);
    }
    .st-btn-danger:hover:not(:disabled) {
      filter: brightness(0.97);
    }
    .st-btn-danger-solid {
      background: var(--color-danger-solid);
      color: #ffffff;
    }
    .st-btn-danger-solid:hover:not(:disabled) {
      background: var(--color-danger-solid-hover);
    }
    .st-btn-text {
      background: transparent;
      color: var(--color-text-secondary);
      padding: 6px 8px;
    }
    .st-btn-text:hover:not(:disabled) {
      color: var(--color-text-strong);
      background: var(--color-surface-lime-soft);
    }
  `]
})
export class ButtonComponent {
  @Input() variant: ButtonVariant = 'primary';
  @Input() size: ButtonSize = 'md';
  @Input() type: 'button' | 'submit' | 'reset' = 'button';
  @Input() disabled = false;
  @Input() loading = false;
  @Input() fullWidth = false;
  @Input() ariaLabel = '';
  @Output() pressed = new EventEmitter<MouseEvent>();

  handleClick(event: MouseEvent): void {
    if (this.disabled || this.loading) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    this.pressed.emit(event);
  }
}
