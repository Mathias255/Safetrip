import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-form-field',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="st-field" [class.st-field-invalid]="invalid || !!error">
      <label *ngIf="label" class="st-field-label" [attr.for]="forId || null">{{ label }}</label>
      <div class="st-field-control">
        <ng-content></ng-content>
      </div>
      <small *ngIf="error" [attr.id]="errorId || null" class="field-error" role="alert">
        <span aria-hidden="true">ⓘ</span>
        <span>{{ error }}</span>
      </small>
      <small *ngIf="!error && hint" class="st-field-hint">{{ hint }}</small>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      min-width: 0;
    }
    .st-field {
      display: grid;
      grid-template-rows: minmax(18px, auto) auto;
      gap: 6px;
      min-width: 0;
    }
    .st-field-label {
      font-size: var(--text-xs);
      font-weight: 700;
      color: var(--color-text-secondary);
      line-height: 1.3;
    }
    .st-field-control {
      display: flex;
      align-items: center;
      min-width: 0;
    }
    .st-field-hint {
      font-size: var(--text-xs);
      color: var(--color-text-muted);
      line-height: 1.4;
    }
  `]
})
export class FormFieldComponent {
  @Input() label = '';
  @Input() forId = '';
  @Input() errorId = '';
  @Input() error = '';
  @Input() hint = '';
  @Input() invalid: boolean | null | undefined = false;
}
