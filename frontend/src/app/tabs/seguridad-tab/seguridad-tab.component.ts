import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LogSeguridadDto, PestanaPortal } from '../../models/safetrip.models';
import { FechaEcPipe } from '../../pipes/fecha-ec.pipe';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { CardComponent } from '../../shared/components/card/card.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import {
  claseSeveridad,
  dispositivoLegible,
  etiquetaEvento,
  etiquetaIp,
  etiquetaSeveridad,
  fechaRelativa
} from '../../utils/formatters';

@Component({
  selector: 'app-seguridad-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    FechaEcPipe,
    BadgeComponent,
    ButtonComponent,
    CardComponent,
    EmptyStateComponent,
    FormFieldComponent
  ],
  template: `
    <section id="panel-incidentes" role="tabpanel" aria-labelledby="tab-incidentes" tabindex="0">
      <app-card variant="panel">
        <div class="section-heading">
          <div>
            <p class="eyebrow">PREVENCIÓN Y RESPUESTA</p>
            <h2>Centro de seguridad</h2>
          </div>
          <app-badge variant="safe" [dot]="true">Monitoreo activo</app-badge>
        </div>

        <div class="incident-grid">
          <app-card variant="incident">
            <span class="incident-icon warning" aria-hidden="true">!</span>
            <h3>Simulación de phishing</h3>
            <p>Bloquea la cuenta, invalida las sesiones y OTP pendientes; el acceso se recupera restableciendo la contraseña.</p>
            <app-button variant="danger" (pressed)="simularPhishing.emit()">
              Simular acceso sospechoso
            </app-button>
          </app-card>

          <app-card variant="incident">
            <span class="incident-icon backup" aria-hidden="true">↻</span>
            <h3>Respaldos de reservas</h3>
            <p>Revisa la fecha de cada copia en el detalle de la reserva y restaura datos de prueba desde “Mis reservas”.</p>
            <app-button variant="outline" (pressed)="navegar.emit('reservas')">
              Ver reservas
            </app-button>
          </app-card>
        </div>

        <div class="log-heading">
          <div>
            <h3>Bitácora de seguridad</h3>
            <span>{{ totalFiltrados }} de {{ totalEventos }} eventos</span>
          </div>
          <div class="button-row">
            <app-button variant="outline" size="sm" [loading]="cargandoLogs" (pressed)="recargarLogs.emit()">
              {{ cargandoLogs ? 'Actualizando…' : 'Actualizar' }}
            </app-button>
            <app-button variant="primary" size="sm" (pressed)="exportarCsv.emit()">
              Exportar CSV
            </app-button>
          </div>
        </div>

        <div class="log-filters">
          <app-form-field label="Buscar texto" forId="log-buscar">
            <input
              id="log-buscar"
              class="st-input"
              type="search"
              [ngModel]="busquedaLog"
              (ngModelChange)="busquedaLogChange.emit($event)"
              name="busquedaLog"
              placeholder="Evento, detalle, dispositivo…"
            />
          </app-form-field>

          <app-form-field label="Tipo" forId="log-tipo">
            <select
              id="log-tipo"
              class="st-select"
              [ngModel]="filtroTipoLog"
              (ngModelChange)="filtroTipoLogChange.emit($event)"
              name="filtroTipoLog"
            >
              <option value="">Todos</option>
              <option *ngFor="let tipo of tiposLog" [value]="tipo">{{ eventLabel(tipo) }}</option>
            </select>
          </app-form-field>

          <app-form-field label="Desde" forId="log-desde">
            <input
              id="log-desde"
              class="st-input"
              type="date"
              [max]="filtroFechaHasta || null"
              [ngModel]="filtroFechaDesde"
              (ngModelChange)="filtroFechaDesdeChange.emit($event)"
              name="filtroFechaDesde"
            />
          </app-form-field>

          <app-form-field label="Hasta" forId="log-hasta">
            <input
              id="log-hasta"
              class="st-input"
              type="date"
              [min]="filtroFechaDesde || null"
              [ngModel]="filtroFechaHasta"
              (ngModelChange)="filtroFechaHastaChange.emit($event)"
              name="filtroFechaHasta"
            />
          </app-form-field>
        </div>

        <div class="log-list" *ngIf="cargandoLogs" aria-label="Cargando bitácora">
          <article *ngFor="let item of [1, 2, 3]" class="skeleton-row">
            <div class="skeleton skeleton-icon"></div>
            <div class="skeleton-copy">
              <div class="skeleton skeleton-line medium"></div>
              <div class="skeleton skeleton-line"></div>
            </div>
          </article>
        </div>

        <div class="log-list" *ngIf="!cargandoLogs">
          <article class="log-item" *ngFor="let log of logsPaginados">
            <span class="log-dot" [class.critical]="log.severidad === 'CRITICA'" aria-hidden="true"></span>
            <div class="log-body">
              <strong>{{ eventLabel(log.tipoEvento) }}</strong>
              <p>{{ log.detalle }}</p>
              <small>
                {{ deviceLabel(log.dispositivo || '') }} · {{ ipLabel(log.ipOrigen || '') }} ·
                <time
                  [attr.title]="log.fechaEvento | fechaEc:'fechaHora'"
                  [attr.aria-label]="'Fecha exacta: ' + (log.fechaEvento | fechaEc:'fechaHora')"
                >
                  {{ relativeTime(log.fechaEvento) }}
                </time>
              </small>
            </div>
            <app-badge [variant]="severityVariant(log.severidad)">
              {{ severityLabel(log.severidad) }}
            </app-badge>
          </article>

          <app-empty-state
            *ngIf="totalFiltrados === 0"
            icon="logs"
            message="No hay eventos con esos filtros."
            suggestion="Prueba limpiando el texto de búsqueda o ampliando el rango de fechas."
          ></app-empty-state>

          <nav *ngIf="totalFiltrados > eventosPorPagina" class="log-pagination" aria-label="Paginación de bitácora">
            <app-button
              variant="outline"
              size="sm"
              [disabled]="paginaLog === 1"
              (pressed)="cambiarPagina.emit(-1)"
            >
              Anterior
            </app-button>
            <span>Página {{ paginaLog }} de {{ paginasLog }}</span>
            <app-button
              variant="outline"
              size="sm"
              [disabled]="paginaLog === paginasLog"
              (pressed)="cambiarPagina.emit(1)"
            >
              Siguiente
            </app-button>
          </nav>
        </div>
      </app-card>
    </section>
  `,
  styles: [`
    .incident-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 13px;
    }
    .incident-grid h3 {
      margin: 0 0 6px;
      font-size: var(--text-lg);
      color: var(--color-text-strong);
    }
    .incident-grid p {
      font-size: var(--text-xs);
      line-height: 1.55;
      color: var(--color-text-muted);
      min-height: 38px;
      margin: 0 0 14px;
    }
    .incident-icon {
      display: grid;
      place-items: center;
      width: 32px;
      height: 32px;
      border-radius: 10px;
      margin-bottom: 12px;
      font-weight: 800;
    }
    .incident-icon.warning {
      background: var(--color-danger-bg);
      color: var(--color-danger);
    }
    .incident-icon.backup {
      background: var(--color-surface-lime-soft);
      color: var(--color-success);
    }
    .log-heading {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-3);
      margin: 26px 0 12px;
    }
    .log-heading h3 {
      font-size: var(--text-md);
      margin: 0 0 4px;
      color: var(--color-text-strong);
    }
    .log-heading span {
      font-size: var(--text-xs);
      color: var(--color-text-muted);
    }
    .log-filters {
      display: grid;
      grid-template-columns: 1.35fr 1fr 1fr 1fr;
      gap: 11px;
      margin: 16px 0 18px;
      align-items: end;
    }
    .log-item {
      display: grid;
      grid-template-columns: auto 1fr auto;
      align-items: center;
      gap: var(--space-3);
      padding: 13px 2px;
      border-bottom: 1px solid var(--color-border-subtle);
    }
    .log-dot {
      width: 9px;
      height: 9px;
      border-radius: var(--radius-full);
      background: var(--color-dot-active);
    }
    .log-dot.critical {
      background: var(--color-danger);
    }
    .log-body {
      min-width: 0;
    }
    .log-body strong {
      font-size: var(--text-sm);
      color: var(--color-text-strong);
    }
    .log-body p {
      font-size: var(--text-xs);
      color: var(--color-text-muted);
      margin: 3px 0;
    }
    .log-body small {
      font-size: var(--text-xs);
      color: var(--color-text-subtle);
    }
    .log-pagination {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
      padding-top: 16px;
      color: var(--color-text-secondary);
      font-size: var(--text-sm);
    }
    @media (max-width: 780px) {
      .incident-grid {
        grid-template-columns: 1fr;
      }
      .log-filters {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 560px) {
      .log-heading {
        flex-direction: column;
        align-items: flex-start;
      }
      .log-filters {
        grid-template-columns: 1fr;
      }
      .log-item {
        grid-template-columns: 1fr auto;
        gap: 8px;
        margin: 9px 0;
        padding: 13px;
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        background: var(--color-surface);
      }
      .log-body {
        grid-column: 1 / -1;
        grid-row: 1;
      }
      .log-item app-badge {
        grid-column: 1;
        grid-row: 2;
      }
      .log-dot {
        grid-column: 2;
        grid-row: 2;
        justify-self: end;
      }
    }
  `]
})
export class SeguridadTabComponent {
  @Input() logsPaginados: LogSeguridadDto[] = [];
  @Input() totalFiltrados = 0;
  @Input() totalEventos = 0;
  @Input() tiposLog: string[] = [];
  @Input() busquedaLog = '';
  @Input() filtroTipoLog = '';
  @Input() filtroFechaDesde = '';
  @Input() filtroFechaHasta = '';
  @Input() paginaLog = 1;
  @Input() paginasLog = 1;
  @Input() eventosPorPagina = 10;
  @Input() cargandoLogs = false;

  @Output() busquedaLogChange = new EventEmitter<string>();
  @Output() filtroTipoLogChange = new EventEmitter<string>();
  @Output() filtroFechaDesdeChange = new EventEmitter<string>();
  @Output() filtroFechaHastaChange = new EventEmitter<string>();
  @Output() cambiarPagina = new EventEmitter<number>();
  @Output() recargarLogs = new EventEmitter<void>();
  @Output() exportarCsv = new EventEmitter<void>();
  @Output() simularPhishing = new EventEmitter<void>();
  @Output() navegar = new EventEmitter<PestanaPortal>();

  eventLabel = etiquetaEvento;
  deviceLabel = dispositivoLegible;
  ipLabel = etiquetaIp;
  relativeTime = fechaRelativa;
  severityLabel = etiquetaSeveridad;

  severityVariant(sev: string): 'baja' | 'media' | 'alta' | 'critica' {
    const key = claseSeveridad(sev).replace('severity-', '');
    if (key === 'media' || key === 'alta' || key === 'critica') return key;
    return 'baja';
  }
}
