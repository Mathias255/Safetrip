import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ReservaDto, PestanaPortal } from '../../models/safetrip.models';
import { FechaEcPipe } from '../../pipes/fecha-ec.pipe';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { CardComponent } from '../../shared/components/card/card.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';

@Component({
  selector: 'app-admin-reservas-tab',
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
  ],
  template: `
    <section id="panel-admin-reservas" role="tabpanel" aria-labelledby="tab-admin-reservas" tabindex="0">
      <app-card variant="panel">
        <div class="section-heading">
          <div>
            <p class="eyebrow">RESERVAS DE USUARIOS</p>
            <h2>Todas las reservas del sistema</h2>
          </div>
          <app-badge variant="safe">{{ reservas.length }} reservas activas</app-badge>
        </div>

        <app-form-field label="Buscar reserva" forId="admin-buscar-reserva">
          <input
            id="admin-buscar-reserva"
            class="st-input"
            type="search"
            [(ngModel)]="busquedaReserva"
            name="busquedaReserva"
            placeholder="Destino, código, proveedor…"
          />
        </app-form-field>

        <div class="reservas-grid" *ngIf="cargandoReservas" aria-label="Cargando reservas">
          <article *ngFor="let item of [1, 2, 3]" class="skeleton-card" aria-hidden="true">
            <div class="skeleton skeleton-image"></div>
            <div class="skeleton-copy">
              <div class="skeleton skeleton-line short"></div>
              <div class="skeleton skeleton-line"></div>
              <div class="skeleton skeleton-line medium"></div>
            </div>
          </article>
        </div>

        <div class="reservas-grid" *ngIf="!cargandoReservas">
          <article class="reserva-row" *ngFor="let r of reservasFiltradas">
            <div class="reserva-info">
              <strong>{{ r.destino }}</strong>
              <span>{{ r.codigoReserva }} · {{ r.proveedor }}</span>
              <small>{{ r.fechaSalida | fechaEc:'fecha' }} – {{ r.fechaRegreso | fechaEc:'fecha' }}</small>
            </div>
            <div class="reserva-meta">
              <span>{{ r.tipoServicio }}</span>
              <app-badge [variant]="estadoBadgeVariant(r.estado)">{{ estadoLegible(r.estado) }}</app-badge>
              <strong>\${{ r.monto }}</strong>
            </div>
            <div class="reserva-actions">
              <app-button variant="outline" size="sm" (pressed)="verDetalle(r)">
                {{ reservaSeleccionada?.id === r.id ? 'Ocultar detalle' : 'Detalle' }}
              </app-button>
            </div>
          </article>

          <app-empty-state
            *ngIf="reservasFiltradas.length === 0"
            icon="trips"
            message="No se encontraron reservas con ese criterio."
            suggestion="Prueba cambiando el texto de búsqueda."
          ></app-empty-state>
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
      .reservas-grid {
        display: flex;
        flex-direction: column;
        gap: 0;
      }
      .reserva-row {
        display: grid;
        grid-template-columns: 2fr 1.5fr auto;
        align-items: center;
        gap: var(--space-3);
        padding: var(--space-3) 0;
        border-bottom: 1px solid var(--color-border-subtle);
      }
      .reserva-info strong {
        display: block;
        font-size: var(--text-base);
        color: var(--color-text-strong);
      }
      .reserva-info span {
        display: block;
        font-size: var(--text-xs);
        color: var(--color-text-muted);
      }
      .reserva-info small {
        font-size: var(--text-xs);
        color: var(--color-text-subtle);
      }
      .reserva-meta {
        display: flex;
        gap: var(--space-2);
        align-items: center;
        flex-wrap: wrap;
      }
      .reserva-meta span {
        font-size: var(--text-xs);
        color: var(--color-text-secondary);
        font-weight: 600;
      }
      .reserva-meta strong {
        font-size: var(--text-base);
        color: var(--color-text-strong);
      }
      .reserva-actions {
        display: flex;
        justify-content: flex-end;
      }
      @media (max-width: 820px) {
        .reserva-row {
          grid-template-columns: 1fr auto;
        }
        .reserva-actions {
          grid-column: 1 / -1;
          justify-content: flex-start;
          margin-top: var(--space-2);
        }
      }
    `,
  ],
})
export class AdminReservasTabComponent {
  @Input() reservas: ReservaDto[] = [];
  @Input() cargandoReservas = false;
  @Output() navegar = new EventEmitter<PestanaPortal>();

  busquedaReserva = '';
  reservaSeleccionada: ReservaDto | null = null;

  get reservasFiltradas(): ReservaDto[] {
    const consulta = this.busquedaReserva.trim().toLocaleLowerCase('es-EC');
    if (!consulta) return this.reservas;
    return this.reservas.filter(r =>
      r.destino.toLocaleLowerCase('es-EC').includes(consulta) ||
      r.codigoReserva.toLocaleLowerCase('es-EC').includes(consulta) ||
      r.proveedor.toLocaleLowerCase('es-EC').includes(consulta)
    );
  }

  estadoLegible = (estado: string): string => {
    const mapa: Record<string, string> = {
      PENDIENTE_PAGO: 'Pendiente de pago',
      CONFIRMADA: 'Confirmada',
      CANCELADA: 'Cancelada',
      COMPROMETIDA: 'Alterada en demo',
    };
    return mapa[estado] || estado;
  };

  estadoBadgeVariant(estado: string): 'baja' | 'media' | 'critica' | 'neutral' {
    if (estado === 'CONFIRMADA') return 'baja';
    if (estado === 'PENDIENTE_PAGO') return 'media';
    if (estado === 'CANCELADA' || estado === 'COMPROMETIDA') return 'critica';
    return 'neutral';
  }

  verDetalle(reserva: ReservaDto): void {
    this.reservaSeleccionada = this.reservaSeleccionada?.id === reserva.id ? null : reserva;
  }
}