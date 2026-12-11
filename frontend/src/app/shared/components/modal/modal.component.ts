import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild
} from '@angular/core';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="open" class="st-modal-backdrop" (click)="onBackdropClick()">
      <section
        #dialogEl
        class="st-modal-dialog"
        [ngClass]="'st-modal-' + size"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="ariaLabel || title || 'Diálogo'"
        (click)="$event.stopPropagation()"
      >
        <button
          *ngIf="showCloseButton"
          type="button"
          class="st-modal-close"
          [attr.aria-label]="closeAriaLabel"
          (click)="requestClose()"
        >
          ×
        </button>
        <div *ngIf="eyebrow || title" class="st-modal-header">
          <p *ngIf="eyebrow" class="eyebrow">{{ eyebrow }}</p>
          <h2 *ngIf="title">{{ title }}</h2>
        </div>
        <ng-content></ng-content>
      </section>
    </div>
  `,
  styles: [`
    .st-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 120;
      display: grid;
      place-items: center;
      overflow-y: auto;
      padding: var(--space-5);
      background: var(--color-backdrop);
      backdrop-filter: blur(5px);
    }
    .st-modal-dialog {
      position: relative;
      width: min(500px, 100%);
      max-height: calc(100vh - 40px);
      overflow-y: auto;
      padding: var(--space-6);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-xl);
      background: var(--color-surface);
      color: var(--color-text);
      box-shadow: var(--shadow-lg);
    }
    .st-modal-sm {
      width: min(440px, 100%);
    }
    .st-modal-lg {
      width: min(900px, 100%);
      background: var(--color-bg);
      padding: var(--space-5);
    }
    .st-modal-header h2 {
      margin: 0;
      font-size: 22px;
      color: var(--color-text-strong);
    }
    .st-modal-close {
      position: absolute;
      top: 12px;
      right: 12px;
      z-index: 2;
      display: grid;
      place-items: center;
      width: 35px;
      height: 35px;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-full);
      background: var(--color-surface);
      color: var(--color-text-secondary);
      font-size: 22px;
      line-height: 1;
      cursor: pointer;
    }
    .st-modal-close:hover {
      background: var(--color-surface-lime-soft);
      color: var(--color-text-strong);
    }
    @media (max-width: 560px) {
      .st-modal-backdrop {
        padding: var(--space-2);
      }
      .st-modal-dialog {
        max-height: calc(100vh - 16px);
        padding: var(--space-5);
        border-radius: var(--radius-lg);
      }
      .st-modal-lg {
        padding: var(--space-3);
      }
    }
  `]
})
export class ModalComponent implements OnChanges, OnDestroy {
  @Input() open = false;
  @Input() title = '';
  @Input() eyebrow = '';
  @Input() ariaLabel = '';
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() closeOnBackdrop = true;
  @Input() showCloseButton = true;
  @Input() closeAriaLabel = 'Cerrar diálogo';
  @Output() closed = new EventEmitter<void>();

  @ViewChild('dialogEl') dialogEl?: ElementRef<HTMLElement>;
  private previousFocus: HTMLElement | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']) {
      if (this.open) {
        this.previousFocus = typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
        setTimeout(() => this.focusFirstElement(), 0);
      } else if (changes['open'].previousValue === true) {
        this.restoreFocus();
      }
    }
  }

  ngOnDestroy(): void {
    this.restoreFocus();
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event: Event): void {
    if (!this.open) return;
    event.stopPropagation();
    this.requestClose();
  }

  @HostListener('document:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (!this.open || event.key !== 'Tab' || !this.dialogEl?.nativeElement) return;
    const focusables = Array.from(
      this.dialogEl.nativeElement.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter(el => el.offsetParent !== null);

    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  onBackdropClick(): void {
    if (this.closeOnBackdrop) {
      this.requestClose();
    }
  }

  requestClose(): void {
    this.closed.emit();
  }

  private focusFirstElement(): void {
    const dialog = this.dialogEl?.nativeElement;
    if (!dialog) return;
    const first = dialog.querySelector<HTMLElement>(
      'input:not([disabled]), select:not([disabled]), button:not(.st-modal-close):not([disabled]), button:not([disabled])'
    );
    first?.focus();
  }

  private restoreFocus(): void {
    const el = this.previousFocus;
    this.previousFocus = null;
    if (el) {
      setTimeout(() => el.focus(), 0);
    }
  }
}
