import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FechaEcPipe } from '../pipes/fecha-ec.pipe';
import { formatearFechaEc, nivelFortalezaPassword } from '../utils/formatters';
import { BadgeComponent } from './components/badge/badge.component';
import { ButtonComponent } from './components/button/button.component';
import { EmptyStateComponent } from './components/empty-state/empty-state.component';
import { FormFieldComponent } from './components/form-field/form-field.component';
import { ModalComponent } from './components/modal/modal.component';
import { ToastComponent } from './components/toast/toast.component';

@Component({
  standalone: true,
  imports: [ButtonComponent, FormFieldComponent, BadgeComponent, ModalComponent, ToastComponent, EmptyStateComponent],
  template: `
    <app-button [loading]="loading" (pressed)="count = count + 1">Guardar</app-button>
    <app-form-field label="Destino" forId="dest" error="Campo requerido">
      <input id="dest" class="st-input" />
    </app-form-field>
    <app-badge variant="critica">Crítica</app-badge>
    <app-modal [open]="modalOpen" title="Confirmar" (closed)="modalOpen = false">
      <button type="button" id="inside-btn">Aceptar</button>
    </app-modal>
    <app-toast variant="error" message="Error de prueba" (dismissed)="dismissed = true"></app-toast>
    <app-empty-state icon="search" message="Sin resultados" suggestion="Prueba otra fecha"></app-empty-state>
  `
})
class TestHostComponent {
  loading = false;
  count = 0;
  modalOpen = false;
  dismissed = false;
}

describe('Reusable UI components and es-EC formatters', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent]
    }).compileComponents();
  });

  it('renders reusable button, form-field, badge, toast, and empty-state', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('app-form-field label')?.textContent).toContain('Destino');
    expect(el.querySelector('app-form-field .field-error')?.textContent).toContain('Campo requerido');
    expect(el.querySelector('app-badge .st-badge-critica')?.textContent).toContain('Crítica');
    expect(el.querySelector('app-toast [role="alert"]')?.textContent).toContain('Error de prueba');
    expect(el.querySelector('app-empty-state .st-empty-title')?.textContent).toContain('Sin resultados');
  });

  it('prevents button clicks while loading and shows spinner', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.componentInstance.loading = true;
    fixture.detectChanges();

    const btn = fixture.nativeElement.querySelector('app-button button') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.querySelector('.spinner')).not.toBeNull();
    btn.click();
    expect(fixture.componentInstance.count).toBe(0);
  });

  it('opens and closes accessible modal with Esc', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.componentInstance.modalOpen = true;
    fixture.detectChanges();

    const dialog = fixture.nativeElement.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog.getAttribute('aria-modal')).toBe('true');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(fixture.componentInstance.modalOpen).toBe(false);
  });

  it('formats dates in es-EC without off-by-one shift on ISO dates', () => {
    const pipe = new FechaEcPipe();
    expect(pipe.transform('2027-01-18', 'fecha')).toContain('18');
    expect(pipe.transform('2027-01-18', 'fecha')).toContain('2027');
    expect(formatearFechaEc('2026-12-09T21:52:00Z', 'fechaHora')).toContain('16:52');
  });

  it('evaluates password strength levels accurately', () => {
    expect(nivelFortalezaPassword('abc').nivel).toBe('debil');
    expect(nivelFortalezaPassword('SafeTrip2026').nivel).toBe('media');
    expect(nivelFortalezaPassword('SafeTrip2026!').nivel).toBe('fuerte');
  });
});
