import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UsuarioAutenticado, PestanaPortal } from '../../models/safetrip.models';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { CardComponent } from '../../shared/components/card/card.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { ToastComponent } from '../../shared/components/toast/toast.component';

@Component({
  selector: 'app-admin-perfil-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    BadgeComponent,
    ButtonComponent,
    CardComponent,
    EmptyStateComponent,
    FormFieldComponent,
    ToastComponent,
  ],
  template: `
    <section id="panel-admin-perfil" role="tabpanel" aria-labelledby="tab-admin-perfil" tabindex="0">
      <app-card variant="panel">
        <div class="section-heading">
          <div>
            <p class="eyebrow">PERFIL DE USUARIO</p>
            <h2>Editar información de perfil</h2>
          </div>
        </div>

        <app-toast *ngIf="mensaje" variant="success" [message]="mensaje" closeAriaLabel="Cerrar" (dismissed)="mensaje = ''"></app-toast>
        <app-toast *ngIf="errorPerfil" variant="error" [message]="errorPerfil" closeAriaLabel="Cerrar error" (dismissed)="errorPerfil = ''"></app-toast>

        <form (ngSubmit)="guardarPerfil()" class="perfil-form">
          <app-form-field
            label="Nombre completo"
            forId="perfil-nombre"
            [invalid]="nombreInput.invalid && (nombreInput.touched || perfilSubmitted)"
            [error]="nombreInput.invalid && (nombreInput.touched || perfilSubmitted) ? 'Ingresa un nombre válido.' : ''"
          >
            <input
              id="perfil-nombre"
              #nombreInput="ngModel"
              class="st-input"
              type="text"
              [(ngModel)]="nombre"
              name="nombre"
              required
              maxlength="100"
              placeholder="Ej. Luis Pacheco"
            />
          </app-form-field>

          <app-form-field
            label="Correo electrónico"
            forId="perfil-email"
            hint="El correo no se puede modificar en esta demostración."
          >
            <input
              id="perfil-email"
              class="st-input"
              type="email"
              [(ngModel)]="email"
              name="email"
              readonly
              placeholder="usuario@correo.com"
            />
          </app-form-field>

          <app-form-field
            label="ID de usuario"
            forId="perfil-id"
            hint="Identificador único de tu cuenta en el sistema."
          >
            <input
              id="perfil-id"
              class="st-input"
              type="text"
              [(ngModel)]="usuarioId"
              name="usuarioId"
              readonly
            />
          </app-form-field>

          <div class="perfil-actions">
            <app-button variant="outline" type="button" (pressed)="cancelarCambios()">Cancelar</app-button>
            <app-button type="submit" variant="primary" [loading]="cargandoGuardar">
              {{ cargandoGuardar ? 'Guardando…' : 'Guardar cambios' }}
            </app-button>
          </div>
        </form>

        <div class="perfil-info" *ngIf="usuarioActual">
          <h3>Información de la cuenta</h3>
          <div class="info-grid">
            <div><strong>Estado:</strong> <span>Activa</span></div>
            <div><strong>Rol:</strong> <span><app-badge variant="session">Usuario</app-badge></span></div>
            <div><strong>Último acceso:</strong> <span>{{ usuarioActual.expiraEn || 'No disponible' }}</span></div>
          </div>
        </div>
      </app-card>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .section-heading {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: var(--space-3);
        margin-bottom: var(--space-5);
      }
      .section-heading h2 {
        margin: 0;
        font-size: var(--text-xl);
        color: var(--color-text-strong);
      }
      .perfil-form {
        display: grid;
        gap: 16px;
        max-width: 520px;
      }
      .perfil-actions {
        display: flex;
        gap: var(--space-2);
        justify-content: flex-end;
        margin-top: 8px;
      }
      .perfil-info {
        margin-top: var(--space-6);
        padding: var(--space-5);
        background: var(--color-surface-subtle);
        border-radius: var(--radius-md);
        border: 1px solid var(--color-border-subtle);
      }
      .perfil-info h3 {
        margin: 0 0 var(--space-3);
        font-size: var(--text-md);
        color: var(--color-text-strong);
      }
      .info-grid {
        display: grid;
        gap: var(--space-2);
        font-size: var(--text-xs);
      }
      .info-grid > div {
        display: flex;
        gap: var(--space-2);
      }
      .info-grid strong {
        color: var(--color-text-secondary);
        min-width: 130px;
      }
      .info-grid span {
        color: var(--color-text);
      }
      @media (max-width: 540px) {
        .perfil-actions {
          flex-direction: column;
        }
        .info-grid > div {
          flex-direction: column;
          align-items: flex-start;
        }
        .info-grid strong {
          min-width: auto;
        }
      }
    `,
  ],
})
export class AdminPerfilTabComponent {
  @Input() usuarioActual: UsuarioAutenticado | null = null;
  @Output() navegar = new EventEmitter<PestanaPortal>();

  perfilSubmitted = false;
  cargandoGuardar = false;
  mensaje = '';
  errorPerfil = '';

  nombre = '';
  email = '';
  usuarioId = '';

  get nombreInput() {
    return { invalid: false, touched: false } as any;
  }

  ngOnChanges(): void {
    if (this.usuarioActual) {
      this.nombre = this.usuarioActual.nombre || '';
      this.email = this.usuarioActual.email || '';
      this.usuarioId = this.usuarioActual.usuarioId || '';
    }
  }

  cancelarCambios(): void {
    if (this.usuarioActual) {
      this.nombre = this.usuarioActual.nombre;
      this.email = this.usuarioActual.email || '';
      this.usuarioId = this.usuarioActual.usuarioId || '';
    }
    this.perfilSubmitted = false;
    this.mensaje = '';
    this.errorPerfil = '';
  }

  guardarPerfil(): void {
    this.perfilSubmitted = true;
    if (!this.nombre.trim()) {
      return;
    }
    this.cargandoGuardar = true;
    setTimeout(() => {
      this.cargandoGuardar = false;
      if (this.usuarioActual) {
        this.usuarioActual.nombre = this.nombre;
      }
      this.mensaje = 'Perfil actualizado correctamente.';
      this.perfilSubmitted = false;
    }, 800);
  }
}