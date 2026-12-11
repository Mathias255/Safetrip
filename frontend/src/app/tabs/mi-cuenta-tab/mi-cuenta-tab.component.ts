import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { LogSeguridadDto, SesionSeguraDto } from '../../models/safetrip.models';
import { FechaEcPipe } from '../../pipes/fecha-ec.pipe';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { CardComponent } from '../../shared/components/card/card.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import {
  claseSeveridad,
  dispositivoLegible,
  etiquetaEvento,
  etiquetaIp,
  etiquetaSeveridad
} from '../../utils/formatters';

@Component({
  selector: 'app-mi-cuenta-tab',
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
    <section id="panel-cuenta" role="tabpanel" aria-labelledby="tab-cuenta" tabindex="0">
      <app-card variant="panel">
        <div class="section-heading">
          <div>
            <p class="eyebrow">DISPOSITIVOS Y ACCESOS</p>
            <h2>Actividad de la cuenta</h2>
          </div>
          <app-button variant="outline" size="sm" [loading]="cargandoSesiones" (pressed)="recargarSesiones.emit()">
            {{ cargandoSesiones ? 'Actualizando…' : 'Actualizar' }}
          </app-button>
        </div>

        <p class="muted">
          La ubicación es aproximada: esta demo solo muestra la IP y no consulta un servicio de geolocalización.
        </p>

        <div class="close-sessions-wrap">
          <app-button variant="danger" [loading]="cargandoCerrarSesiones" (pressed)="cerrarOtras.emit()">
            {{ cargandoCerrarSesiones ? 'Cerrando…' : 'Cerrar las demás sesiones' }}
          </app-button>
        </div>

        <div class="session-list">
          <div *ngIf="cargandoSesiones" class="skeleton-list" aria-label="Cargando sesiones">
            <div *ngFor="let item of [1, 2, 3]" class="skeleton-row">
              <div class="skeleton skeleton-icon"></div>
              <div class="skeleton-copy">
                <div class="skeleton skeleton-line medium"></div>
                <div class="skeleton skeleton-line short"></div>
              </div>
            </div>
          </div>

          <ng-container *ngIf="!cargandoSesiones">
            <article *ngFor="let sesion of sesionesVisibles" class="session-card">
              <span class="session-indicator" [class.inactive]="!sesion.activa" aria-hidden="true"></span>
              <div class="session-info">
                <strong class="session-device">
                  {{ deviceLabel(sesion.dispositivo) }}
                  <app-badge *ngIf="sesion.id === sesionActualId" variant="session">Esta sesión</app-badge>
                </strong>
                <small>
                  {{ ipLabel(sesion.ipOrigen) }} ·
                  {{ ipLabel(sesion.ipOrigen) === 'Este equipo' ? 'Equipo actual' : sesion.ubicacionAproximada }}
                </small>
                <small>Último acceso: {{ sesion.ultimoAccesoEn | fechaEc:'fechaHora' }}</small>
              </div>
              <span class="session-state">{{ sesion.activa ? 'Activa' : 'Cerrada' }}</span>
            </article>

            <app-empty-state
              *ngIf="sesiones.length === 0"
              icon="sessions"
              message="No hay actividad de sesiones registrada."
            ></app-empty-state>

            <div *ngIf="sesiones.length > 5" class="show-more-wrap">
              <app-button variant="text" size="sm" (pressed)="toggleMostrarTodas.emit()">
                {{ mostrarTodasSesiones ? 'Ver menos' : 'Ver más sesiones' }}
              </app-button>
            </div>
          </ng-container>
        </div>

        <div class="activity-log">
          <h3>Últimos accesos</h3>
          <article *ngFor="let evento of ultimosEventos" class="activity-row">
            <strong>{{ eventLabel(evento.tipoEvento) }}</strong>
            <span>{{ deviceLabel(evento.dispositivo || '') }} · {{ ipLabel(evento.ipOrigen || '') }}</span>
            <app-badge [variant]="severityVariant(evento.severidad)">
              {{ severityLabel(evento.severidad) }}
            </app-badge>
            <small>{{ evento.fechaEvento | fechaEc:'fechaHora' }}</small>
          </article>
          <app-empty-state
            *ngIf="ultimosEventos.length === 0"
            icon="logs"
            message="Sin accesos recientes registrados."
          ></app-empty-state>
        </div>
      </app-card>
    </section>
  `,
  styles: [`
    .close-sessions-wrap {
      margin-top: 8px;
    }
    .session-list {
      margin-top: 20px;
    }
    .session-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 14px 2px;
      border-top: 1px solid var(--color-border-subtle);
    }
    .session-indicator {
      width: 9px;
      height: 9px;
      flex: none;
      border-radius: var(--radius-full);
      background: var(--color-dot-active);
    }
    .session-indicator.inactive {
      background: var(--color-dot-inactive);
    }
    .session-info {
      display: grid;
      gap: 4px;
      flex: 1;
      min-width: 0;
    }
    .session-device {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      font-size: var(--text-sm);
      color: var(--color-text-strong);
    }
    .session-info small,
    .session-state {
      font-size: var(--text-xs);
      color: var(--color-text-muted);
    }
    .session-state {
      font-weight: 700;
      color: var(--color-text-secondary);
    }
    .show-more-wrap {
      margin-top: 8px;
    }
    .activity-log {
      margin-top: 26px;
    }
    .activity-log h3 {
      margin: 0 0 10px;
      font-size: var(--text-md);
      color: var(--color-text-strong);
    }
    .activity-row {
      display: grid;
      grid-template-columns: minmax(170px, 1fr) minmax(180px, 1.2fr) auto auto;
      align-items: center;
      gap: 12px;
      padding: 11px 0;
      border-top: 1px solid var(--color-border-subtle);
      font-size: var(--text-xs);
    }
    .activity-row strong {
      color: var(--color-text-strong);
    }
    .activity-row span,
    .activity-row small {
      color: var(--color-text-muted);
    }
    @media (max-width: 720px) {
      .activity-row {
        grid-template-columns: 1fr auto;
      }
      .activity-row span {
        grid-column: 1 / -1;
      }
    }
    @media (max-width: 520px) {
      .session-card {
        align-items: flex-start;
      }
      .activity-row {
        grid-template-columns: 1fr;
        gap: 6px;
      }
    }
  `]
})
export class MiCuentaTabComponent {
  @Input() sesiones: SesionSeguraDto[] = [];
  @Input() sesionesVisibles: SesionSeguraDto[] = [];
  @Input() sesionActualId = '';
  @Input() mostrarTodasSesiones = false;
  @Input() ultimosEventos: LogSeguridadDto[] = [];
  @Input() cargandoSesiones = false;
  @Input() cargandoCerrarSesiones = false;

  @Output() recargarSesiones = new EventEmitter<void>();
  @Output() cerrarOtras = new EventEmitter<void>();
  @Output() toggleMostrarTodas = new EventEmitter<void>();

  deviceLabel = dispositivoLegible;
  ipLabel = etiquetaIp;
  eventLabel = etiquetaEvento;
  severityLabel = etiquetaSeveridad;

  severityVariant(sev: string): 'baja' | 'media' | 'alta' | 'critica' {
    const key = claseSeveridad(sev).replace('severity-', '');
    if (key === 'media' || key === 'alta' || key === 'critica') return key;
    return 'baja';
  }
}
