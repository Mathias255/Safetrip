import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { AlertaAgrupada, PestanaPortal, ReservaDto } from '../../models/safetrip.models';
import { FechaEcPipe } from '../../pipes/fecha-ec.pipe';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { CardComponent } from '../../shared/components/card/card.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import {
  claseSeveridad,
  etiquetaEstadoReserva,
  etiquetaSeveridad
} from '../../utils/formatters';

@Component({
  selector: 'app-resumen-tab',
  standalone: true,
  imports: [
    CommonModule,
    FechaEcPipe,
    BadgeComponent,
    ButtonComponent,
    CardComponent,
    EmptyStateComponent
  ],
  template: `
    <section id="panel-inicio" class="dashboard" role="tabpanel" aria-labelledby="tab-inicio" tabindex="0">
      <div class="dashboard-heading">
        <div>
          <p class="eyebrow">BUEN VIAJE, {{ nombreUsuario | uppercase }}</p>
          <h1>Tu viaje empieza aquí.</h1>
        </div>
        <app-button variant="primary" (pressed)="navegar.emit('buscar')">
          Explorar viajes <span aria-hidden="true">→</span>
        </app-button>
      </div>

      <div class="metric-grid">
        <app-card variant="metric" class="metric-card">
          <span class="metric-label">Reservas activas</span>
          <strong class="metric-value">{{ reservasProximas.length }}</strong>
          <small class="metric-sub">Próximos itinerarios</small>
        </app-card>
        <app-card variant="metric" class="metric-card">
          <span class="metric-label">Pagos por confirmar</span>
          <strong class="metric-value">{{ pagosPendientes }}</strong>
          <small class="metric-sub">Verificación MFA requerida</small>
        </app-card>
        <app-card variant="metric" class="metric-card">
          <span class="metric-label">Alertas recientes</span>
          <strong class="metric-value">{{ alertasRecientes.length }}</strong>
          <small class="metric-sub">Eventos de prioridad alta</small>
        </app-card>
        <app-card variant="metric" class="metric-card provider-metric">
          <span class="metric-label">Gestión de proveedores</span>
          <strong class="metric-value">4</strong>
          <small class="metric-sub">Categorías de servicios externos</small>
          <app-button variant="text" size="sm" (pressed)="navegar.emit('proveedores')">Revisar medidas →</app-button>
        </app-card>
      </div>

      <div class="dashboard-columns">
        <app-card variant="panel">
          <div class="section-heading">
            <div>
              <p class="eyebrow">TU ITINERARIO</p>
              <h2>Próximas reservas</h2>
            </div>
            <app-button variant="text" size="sm" (pressed)="navegar.emit('reservas')">Ver todas →</app-button>
          </div>

          <div *ngIf="cargandoReservas" class="skeleton-list" aria-label="Cargando próximas reservas">
            <article *ngFor="let item of [1, 2]" class="skeleton-row">
              <div class="skeleton skeleton-icon"></div>
              <div class="skeleton-copy">
                <div class="skeleton skeleton-line medium"></div>
                <div class="skeleton skeleton-line short"></div>
              </div>
            </article>
          </div>

          <ng-container *ngIf="!cargandoReservas">
            <article *ngFor="let reserva of reservasProximas" class="dashboard-trip">
              <span class="trip-date">{{ reserva.fechaSalida | fechaEc:'diaMes' }}</span>
              <div>
                <strong>{{ reserva.destino }}</strong>
                <small>{{ reserva.tipoServicio }} · {{ reserva.proveedor }} · {{ estadoLegible(reserva.estado) }}</small>
              </div>
            </article>
            <app-empty-state
              *ngIf="reservasProximas.length === 0"
              icon="trips"
              message="Todavía no tienes viajes programados."
              suggestion="Explora el catálogo para reservar un vuelo o estadía de prueba."
            ></app-empty-state>
          </ng-container>
        </app-card>

        <app-card variant="panel">
          <div class="section-heading">
            <div>
              <p class="eyebrow">MONITOREO</p>
              <h2>Alertas recientes</h2>
            </div>
            <app-button variant="text" size="sm" (pressed)="navegar.emit('incidentes')">Bitácora →</app-button>
          </div>

          <div *ngIf="cargandoLogs" class="skeleton-list" aria-label="Cargando alertas recientes">
            <article *ngFor="let item of [1, 2]" class="skeleton-row">
              <div class="skeleton skeleton-icon"></div>
              <div class="skeleton-copy">
                <div class="skeleton skeleton-line medium"></div>
                <div class="skeleton skeleton-line short"></div>
              </div>
            </article>
          </div>

          <ng-container *ngIf="!cargandoLogs">
            <article *ngFor="let alerta of alertasRecientes" class="dashboard-alert">
              <span class="alert-mark" aria-hidden="true">!</span>
              <div class="alert-body">
                <strong>{{ alerta.resumen }}</strong>
                <small>{{ alerta.detalle }}</small>
              </div>
              <app-badge [variant]="severidadVariant(alerta.severidad)">
                {{ severidadTexto(alerta.severidad) }}
              </app-badge>
            </article>
            <app-empty-state
              *ngIf="alertasRecientes.length === 0"
              icon="logs"
              message="Sin alertas de prioridad alta."
              suggestion="Tu cuenta no registra incidentes recientes."
            ></app-empty-state>
          </ng-container>
        </app-card>
      </div>
    </section>
  `,
  styles: [`
    .dashboard {
      padding: 10px 0 20px;
    }
    .dashboard-heading {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: var(--space-3);
      margin: 26px 0 20px;
    }
    .dashboard-heading h1 {
      font-size: var(--text-2xl);
      letter-spacing: -1px;
      margin: 0;
      color: var(--color-text-strong);
    }
    .metric-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: var(--space-3);
      margin-bottom: var(--space-4);
    }
    .provider-metric app-button { justify-self: start; margin-top: 3px; }
    .metric-label,
    .metric-sub {
      font-size: var(--text-xs);
      color: var(--color-text-muted);
    }
    .metric-value {
      font-size: var(--text-2xl);
      color: var(--color-text-strong);
      line-height: 1.1;
    }
    .dashboard-columns {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-4);
    }
    .dashboard-trip,
    .dashboard-alert {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-3) 0;
      border-top: 1px solid var(--color-border-subtle);
    }
    .dashboard-alert {
      align-items: flex-start;
    }
    .dashboard-trip > div,
    .alert-body {
      display: grid;
      gap: 4px;
      flex: 1;
      min-width: 0;
    }
    .dashboard-trip strong,
    .dashboard-alert strong {
      font-size: var(--text-sm);
      color: var(--color-text-strong);
    }
    .dashboard-trip small,
    .dashboard-alert small {
      font-size: var(--text-xs);
      color: var(--color-text-muted);
    }
    .trip-date {
      min-width: 52px;
      padding: 8px 6px;
      border-radius: var(--radius-sm);
      text-align: center;
      background: var(--color-surface-lime-soft);
      color: var(--color-accent-text);
      font-size: var(--text-xs);
      font-weight: 700;
    }
    .alert-mark {
      width: 28px;
      height: 28px;
      flex: none;
      display: grid;
      place-items: center;
      border-radius: var(--radius-full);
      background: var(--color-danger-bg);
      color: var(--color-danger);
      font-weight: 800;
    }
    @media (max-width: 820px) {
      .metric-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .dashboard-columns {
        grid-template-columns: 1fr;
      }
    }
    @media (max-width: 560px) {
      .metric-grid {
        grid-template-columns: 1fr;
      }
      .dashboard-heading {
        align-items: flex-start;
        flex-direction: column;
      }
      .dashboard-heading h1 {
        font-size: 25px;
      }
    }
  `]
})
export class ResumenTabComponent {
  @Input() nombreUsuario = '';
  @Input() reservasProximas: ReservaDto[] = [];
  @Input() pagosPendientes = 0;
  @Input() alertasRecientes: AlertaAgrupada[] = [];
  @Input() cargandoReservas = false;
  @Input() cargandoLogs = false;
  @Output() navegar = new EventEmitter<PestanaPortal>();

  estadoLegible = etiquetaEstadoReserva;
  severidadTexto = etiquetaSeveridad;

  severidadVariant(sev: string): 'baja' | 'media' | 'alta' | 'critica' {
    const key = claseSeveridad(sev).replace('severity-', '');
    if (key === 'media' || key === 'alta' || key === 'critica') return key;
    return 'baja';
  }
}
