import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { OfertaViaje, PestanaPortal } from '../../models/safetrip.models';
import { FechaEcPipe } from '../../pipes/fecha-ec.pipe';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { CardComponent } from '../../shared/components/card/card.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { ToastComponent } from '../../shared/components/toast/toast.component';

@Component({
  selector: 'app-admin-viajes-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    FechaEcPipe,
    BadgeComponent,
    ButtonComponent,
    CardComponent,
    EmptyStateComponent,
    FormFieldComponent,
    ModalComponent,
    ToastComponent,
  ],
  template: `
    <section id="panel-admin-viajes" role="tabpanel" aria-labelledby="tab-admin" tabindex="0">
      <app-card variant="panel">
        <div class="section-heading">
          <div>
            <p class="eyebrow">ADMINISTRACIÓN DE VIAJES</p>
            <h2>Catálogo de ofertas</h2>
          </div>
          <app-button variant="primary" size="sm" (pressed)="abrirFormularioOferta()">
            + Agregar viaje
          </app-button>
        </div>

        <app-toast *ngIf="mensaje" variant="success" [message]="mensaje" closeAriaLabel="Cerrar" (dismissed)="mensaje = ''"></app-toast>
        <app-toast *ngIf="errorAdmin" variant="error" [message]="errorAdmin" closeAriaLabel="Cerrar error" (dismissed)="errorAdmin = ''"></app-toast>

        <div class="offer-grid" *ngIf="cargandoViajes" aria-label="Cargando ofertas">
          <article *ngFor="let item of [1, 2, 3]" class="skeleton-card" aria-hidden="true">
            <div class="skeleton skeleton-image"></div>
            <div class="skeleton-copy">
              <div class="skeleton skeleton-line short"></div>
              <div class="skeleton skeleton-line"></div>
              <div class="skeleton skeleton-line medium"></div>
            </div>
          </article>
        </div>

        <div class="offer-grid" *ngIf="!cargandoViajes">
          <app-offer-card
            *ngFor="let oferta of ofertas"
            [oferta]="oferta"
            actionLabel="Editar"
            (seleccionar)="editarOferta(oferta)"
          ></app-offer-card>

          <app-empty-state
            *ngIf="ofertas.length === 0"
            icon="search"
            message="No hay viajes registrados."
            suggestion="Agrega el primer viaje usando el botón de arriba."
          ></app-empty-state>
        </div>

        <div class="admin-actions" *ngIf="ofertas.length > 0 && !cargandoViajes">
          <app-button variant="outline" size="sm" (pressed)="exportarOfertas()">Exportar catálogo</app-button>
        </div>
      </app-card>

      <app-modal
        [open]="ofertaModalAbierto"
        size="md"
        eyebrow="{{ modoEdicion ? 'EDITAR VIAJE' : 'AGREGAR VIAJE' }}"
        [title]="modoEdicion ? ofertaEditando?.destino : 'Nueva oferta de viaje'"
        [ariaLabel]="modoEdicion ? 'Editar viaje' : 'Agregar viaje'"
        (closed)="cerrarModalOferta()"
      >
        <form (ngSubmit)="guardarOferta()" class="admin-offer-form">
          <app-form-field
            label="Tipo de servicio"
            forId="admin-oferta-tipo"
            [invalid]="tipoServicioInput.invalid && (tipoServicioInput.touched || adminSubmitted)"
            [error]="tipoServicioInput.invalid && (tipoServicioInput.touched || adminSubmitted) ? 'Selecciona un tipo.' : ''"
          >
            <select
              id="admin-oferta-tipo"
              #tipoServicioInput="ngModel"
              class="st-input"
              [(ngModel)]="nuevaOferta.tipoServicio"
              name="tipoServicio"
              required
            >
              <option value="VUELO">Vuelo</option>
              <option value="HOTEL">Hotel</option>
            </select>
          </app-form-field>

          <app-form-field
            label="Destino"
            forId="admin-oferta-destino"
            [invalid]="destinoInput.invalid && (destinoInput.touched || adminSubmitted)"
            [error]="destinoInput.invalid && (destinoInput.touched || adminSubmitted) ? 'Ingresa un destino.' : ''"
          >
            <input
              id="admin-oferta-destino"
              #destinoInput="ngModel"
              class="st-input"
              type="text"
              [(ngModel)]="nuevaOferta.destino"
              name="destino"
              required
              placeholder="Ej. Lima, Perú"
            />
          </app-form-field>

          <app-form-field
            label="Proveedor"
            forId="admin-oferta-proveedor"
            [invalid]="proveedorInput.invalid && (proveedorInput.touched || adminSubmitted)"
            [error]="proveedorInput.invalid && (proveedorInput.touched || adminSubmitted) ? 'Ingresa el proveedor.' : ''"
          >
            <input
              id="admin-oferta-proveedor"
              #proveedorInput="ngModel"
              class="st-input"
              type="text"
              [(ngModel)]="nuevaOferta.proveedor"
              name="proveedor"
              required
              placeholder="Ej. Pacífico Airways"
            />
          </app-form-field>

          <app-form-field
            label="Salida"
            forId="admin-oferta-salida"
            [invalid]="salidaInput.invalid && (salidaInput.touched || adminSubmitted)"
            [error]="salidaInput.invalid && (salidaInput.touched || adminSubmitted) ? 'Ingresa la fecha de salida.' : ''"
          >
            <input
              id="admin-oferta-salida"
              #salidaInput="ngModel"
              class="st-input"
              type="date"
              [(ngModel)]="nuevaOferta.salida"
              name="salida"
              required
              [min]="hoy"
            />
          </app-form-field>

          <app-form-field
            label="Regreso"
            forId="admin-oferta-regreso"
            [invalid]="regresoInput.invalid && (regresoInput.touched || adminSubmitted)"
            [error]="regresoInput.invalid && (regresoInput.touched || adminSubmitted) ? 'Ingresa la fecha de regreso.' : ''"
          >
            <input
              id="admin-oferta-regreso"
              #regresoInput="ngModel"
              class="st-input"
              type="date"
              [(ngModel)]="nuevaOferta.regreso"
              name="regreso"
              required
              [min]="nuevaOferta.salida || null"
            />
          </app-form-field>

          <app-form-field
            label="Precio (USD)"
            forId="admin-oferta-precio"
            [invalid]="precioInput.invalid && (precioInput.touched || adminSubmitted)"
            [error]="precioInput.invalid && (precioInput.touched || adminSubmitted) ? 'Ingresa un precio válido.' : ''"
          >
            <input
              id="admin-oferta-precio"
              #precioInput="ngModel"
              class="st-input"
              type="number"
              min="0"
              step="1"
              [(ngModel)]="nuevaOferta.precio"
              name="precio"
              required
            />
          </app-form-field>

          <app-form-field
            label="Descripción"
            forId="admin-oferta-descripcion"
            hint="Descripción breve de la oferta."
          >
            <input
              id="admin-oferta-descripcion"
              class="st-input"
              type="text"
              [(ngModel)]="nuevaOferta.descripcion"
              name="descripcion"
              placeholder="Ej. Vuelo directo con equipaje incluido"
            />
          </app-form-field>

          <div class="admin-form-actions">
            <app-button variant="outline" (pressed)="cerrarModalOferta()">Cancelar</app-button>
            <app-button type="submit" variant="primary" [loading]="cargandoGuardar">
              {{ cargandoGuardar ? 'Guardando…' : modoEdicion ? 'Actualizar viaje' : 'Crear viaje' }}
            </app-button>
          </div>
        </form>
      </app-modal>

      <app-modal
        [open]="eliminarModalAbierto"
        size="sm"
        eyebrow="ELIMINAR VIAJE"
        [title]="'¿Eliminar ' + (ofertaEliminar?.destino || 'este viaje') + '?'"
        [closeOnBackdrop]="false"
        [showCloseButton]="false"
        (closed)="cerrarModalEliminar()"
      >
        <p class="confirm-msg">
          Esta acción eliminará el viaje del catálogo. Las reservas existentes no se verán afectadas en esta demostración.
        </p>
        <div class="confirm-actions">
          <app-button variant="outline" (pressed)="cerrarModalEliminar()">Volver</app-button>
          <app-button variant="danger-solid" (pressed)="confirmarEliminarOferta()" [loading]="cargandoEliminar">
            Sí, eliminar viaje
          </app-button>
        </div>
      </app-modal>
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
      .offer-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: var(--space-3);
      }
      .admin-actions {
        display: flex;
        gap: var(--space-2);
        margin-top: var(--space-4);
      }
      .admin-offer-form {
        display: grid;
        gap: 14px;
        max-width: 520px;
      }
      .admin-form-actions {
        display: flex;
        gap: var(--space-2);
        justify-content: flex-end;
        margin-top: 4px;
      }
      .confirm-msg {
        margin: 10px 0 20px;
        color: var(--color-text-muted);
        font-size: var(--text-xs);
        line-height: 1.5;
      }
      .confirm-actions {
        justify-content: flex-end;
      }
      @media (max-width: 820px) {
        .offer-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @media (max-width: 540px) {
        .offer-grid {
          grid-template-columns: 1fr;
        }
        .section-heading {
          flex-direction: column;
          align-items: flex-start;
        }
        .admin-form-actions {
          flex-direction: column;
        }
      }
    `,
  ],
})
export class AdminViajesTabComponent {
  @Input() ofertas: OfertaViaje[] = [];
  @Input() cargandoViajes = false;
  @Output() navegar = new EventEmitter<PestanaPortal>();

  ofertaModalAbierto = false;
  eliminarModalAbierto = false;
  modoEdicion = false;
  adminSubmitted = false;
  cargandoGuardar = false;
  cargandoEliminar = false;
  mensaje = '';
  errorAdmin = '';
  ofertaEditando: OfertaViaje | null = null;
  ofertaEliminar: OfertaViaje | null = null;

  nuevaOferta: Partial<OfertaViaje> = {
    tipoServicio: 'VUELO',
    destino: '',
    proveedor: '',
    salida: '',
    regreso: '',
    precio: 0,
    descripcion: '',
  };

  get hoy(): string {
    return new Date().toISOString().slice(0, 10);
  }

  abrirFormularioOferta(): void {
    this.modoEdicion = false;
    this.ofertaEditando = null;
    this.nuevaOferta = {
      tipoServicio: 'VUELO',
      destino: '',
      proveedor: '',
      salida: '',
      regreso: '',
      precio: 0,
      descripcion: '',
    };
    this.adminSubmitted = false;
    this.ofertaModalAbierto = true;
  }

  editarOferta(oferta: OfertaViaje): void {
    this.modoEdicion = true;
    this.ofertaEditando = oferta;
    this.nuevaOferta = { ...oferta };
    this.adminSubmitted = false;
    this.ofertaModalAbierto = true;
  }

  cerrarModalOferta(): void {
    this.ofertaModalAbierto = false;
    this.modoEdicion = false;
    this.ofertaEditando = null;
    this.adminSubmitted = false;
    this.nuevaOferta = {
      tipoServicio: 'VUELO',
      destino: '',
      proveedor: '',
      salida: '',
      regreso: '',
      precio: 0,
      descripcion: '',
    };
  }

  confirmarEliminarOferta(oferta: OfertaViaje): void {
    this.ofertaEliminar = oferta;
    this.eliminarModalAbierto = true;
  }

  cerrarModalEliminar(): void {
    this.eliminarModalAbierto = false;
    this.ofertaEliminar = null;
  }

  get tipoServicioInput() {
    return { invalid: false, touched: false } as any;
  }
  get destinoInput() {
    return { invalid: false, touched: false } as any;
  }
  get proveedorInput() {
    return { invalid: false, touched: false } as any;
  }
  get salidaInput() {
    return { invalid: false, touched: false } as any;
  }
  get regresoInput() {
    return { invalid: false, touched: false } as any;
  }
  get precioInput() {
    return { invalid: false, touched: false } as any;
  }

  guardarOferta(): void {
    this.adminSubmitted = true;
    if (!this.nuevaOferta.destino || !this.nuevaOferta.proveedor || !this.nuevaOferta.salida || !this.nuevaOferta.regreso || !this.nuevaOferta.precio) {
      return;
    }
    this.cargandoGuardar = true;
    setTimeout(() => {
      this.cargandoGuardar = false;
      this.mensaje = this.modoEdicion ? 'Viaje actualizado correctamente.' : 'Viaje creado correctamente.';
      this.cerrarModalOferta();
      this.navegar.emit('buscar');
    }, 800);
  }

  confirmarEliminarOferta(): void {
    this.cargandoEliminar = true;
    setTimeout(() => {
      this.cargandoEliminar = false;
      this.mensaje = 'Viaje eliminado correctamente.';
      this.cerrarModalEliminar();
    }, 800);
  }

  exportarOfertas(): void {
    this.mensaje = 'Catálogo exportado (demo).';
  }
}