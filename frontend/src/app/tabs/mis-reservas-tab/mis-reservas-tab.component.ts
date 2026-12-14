import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  NuevaReservaForm,
  PagoPendiente,
  PestanaPortal,
  ReservaDto,
  ResultadoIntegridad
} from '../../models/safetrip.models';
import { FechaEcPipe } from '../../pipes/fecha-ec.pipe';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { CardComponent } from '../../shared/components/card/card.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { etiquetaEstadoReserva } from '../../utils/formatters';

@Component({
  selector: 'app-mis-reservas-tab',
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
    <section id="panel-reservas" role="tabpanel" aria-labelledby="tab-reservas" tabindex="0">
      <app-card variant="panel">
        <div class="section-heading">
          <div>
            <p class="eyebrow">ITINERARIOS Y PAGOS</p>
            <h2>Mis reservas</h2>
          </div>
          <app-badge variant="safe">✓ Aprobación MFA</app-badge>
        </div>

        <ng-container *ngIf="nuevaReserva.ofertaId || nuevaReserva.destinoId; else elegirOferta">
          <form (ngSubmit)="crearReserva.emit()" class="booking-form">
            <div class="demo-booking-note" *ngIf="nuevaReserva.destinoId">
              <strong>Simulación, sin compra real.</strong>
              <span>El precio es demostrativo y el proveedor no confirma horarios ni disponibilidad.</span>
            </div>
            <app-form-field label="Destino" forId="res-destino">
              <input
                id="res-destino"
                class="st-input"
                type="text"
                [(ngModel)]="nuevaReserva.destino"
                name="destino"
                required
                readonly
              />
            </app-form-field>

            <app-form-field label="Tipo" forId="res-tipo">
              <select
                id="res-tipo"
                class="st-select"
                [ngModel]="nuevaReserva.tipoServicio"
                name="tipoServicio"
                aria-label="Tipo de servicio"
              >
                <option value="VUELO">VUELO</option>
                <option value="HOTEL">HOTEL</option>
                <option value="DESTINO">DESTINO</option>
              </select>
            </app-form-field>

            <app-form-field label="Proveedor" forId="res-proveedor">
                <select
                  *ngIf="nuevaReserva.destinoId"
                  id="res-proveedor"
                  class="st-select"
                  [(ngModel)]="nuevaReserva.proveedor"
                  name="proveedor"
                  required
                >
                  <option value="" disabled>Selecciona un proveedor de demostración</option>
                  <option *ngFor="let proveedor of proveedoresTransporte" [value]="proveedor">{{ proveedor }}</option>
                </select>
                <input
                  *ngIf="!nuevaReserva.destinoId"
                id="res-proveedor"
                class="st-input"
                type="text"
                [(ngModel)]="nuevaReserva.proveedor"
                name="proveedor"
                required
                readonly
              />
            </app-form-field>

            <app-form-field label="Salida" forId="res-salida">
              <input
                id="res-salida"
                class="st-input"
                type="date"
                [(ngModel)]="nuevaReserva.fechaSalida"
                name="fechaSalida"
                [max]="nuevaReserva.fechaRegreso || null"
                required
                [readonly]="!nuevaReserva.destinoId"
              />
            </app-form-field>

            <app-form-field label="Regreso" forId="res-regreso">
              <input
                id="res-regreso"
                class="st-input"
                type="date"
                [(ngModel)]="nuevaReserva.fechaRegreso"
                name="fechaRegreso"
                [min]="nuevaReserva.fechaSalida || null"
                required
                [readonly]="!nuevaReserva.destinoId"
              />
            </app-form-field>

            <app-form-field [label]="nuevaReserva.destinoId ? 'Monto simulado (USD)' : 'Monto (USD)'" forId="res-monto">
              <input
                id="res-monto"
                class="st-input"
                type="text"
                [value]="nuevaReserva.monto ?? ''"
                placeholder="Se calcula desde la oferta"
                readonly
              />
            </app-form-field>

            <app-form-field
              class="passenger-field"
              label="Pasajeros ficticios (separados por coma)"
              forId="res-pasajeros"
              [error]="!nuevaReserva.pasajerosTexto.trim() ? 'Ingresa al menos un pasajero ficticio.' : ''"
            >
              <input
                id="res-pasajeros"
                class="st-input"
                [class.invalid]="!nuevaReserva.pasajerosTexto.trim()"
                type="text"
                [(ngModel)]="nuevaReserva.pasajerosTexto"
                name="pasajeros"
                required
                placeholder="Pasajero de prueba 1"
              />
            </app-form-field>

            <div class="booking-submit-wrap">
              <app-button
                type="submit"
                variant="primary"
                [fullWidth]="true"
                [loading]="cargandoCrear"
                [disabled]="!nuevaReserva.pasajerosTexto.trim()"
              >
                {{ cargandoCrear ? 'Creando reserva…' : 'Crear y validar pago' }}
                <span *ngIf="!cargandoCrear" aria-hidden="true">→</span>
              </app-button>
            </div>
          </form>
        </ng-container>

        <ng-template #elegirOferta>
          <app-empty-state
            icon="trips"
            message="Primero elige una oferta del catálogo para crear una reserva con precio validado por el servidor."
          >
            <app-button variant="outline" size="sm" (pressed)="navegar.emit('buscar')">
              Buscar viajes →
            </app-button>
          </app-empty-state>
        </ng-template>

        <div *ngIf="pagoPendiente" class="payment-box">
          <div>
            <p class="eyebrow">AUTORIZACIÓN DE PAGO</p>
            <h3>Un paso antes de confirmar</h3>
            <p class="muted">La reserva seguirá pendiente hasta verificar el OTP.</p>
          </div>
          <p *ngIf="pagoPendiente.codigoOtpSimulado" class="otp-demo">
            OTP de demostración <strong>{{ pagoPendiente.codigoOtpSimulado }}</strong>
          </p>
          <form (ngSubmit)="confirmarPago.emit()" class="payment-form">
            <app-form-field label="Código OTP de pago" forId="pago-otp">
              <input
                id="pago-otp"
                class="st-input"
                type="text"
                [ngModel]="codigoOtpPago"
                (ngModelChange)="codigoOtpPagoChange.emit($event)"
                name="codigoOtpPago"
                required
                inputmode="numeric"
                pattern="[0-9]{6}"
                maxlength="6"
                autocomplete="one-time-code"
                placeholder="Código de 6 dígitos"
              />
            </app-form-field>
            <app-button type="submit" variant="primary" [loading]="cargandoPago">
              {{ cargandoPago ? 'Validando…' : 'Aprobar pago' }}
            </app-button>
          </form>
        </div>

        <div class="booking-list" *ngIf="cargandoReservas" aria-label="Cargando reservas">
          <article *ngFor="let item of [1, 2]" class="skeleton-row">
            <div class="skeleton skeleton-icon"></div>
            <div class="skeleton-copy">
              <div class="skeleton skeleton-line medium"></div>
              <div class="skeleton skeleton-line short"></div>
            </div>
          </article>
        </div>

        <div class="booking-list" *ngIf="!cargandoReservas && reservas.length">
          <article class="booking" *ngFor="let r of reservas">
            <div class="booking-icon" aria-hidden="true">{{ r.tipoServicio === 'HOTEL' ? '⌂' : r.tipoServicio === 'DESTINO' ? '◎' : '✈' }}</div>
            <div class="booking-main">
              <div class="booking-title-row">
                <strong>{{ r.destino }}</strong>
                <app-badge [variant]="estadoBadgeVariant(r.estado)">{{ estadoLegible(r.estado) }}</app-badge>
              </div>
              <span>{{ r.codigoReserva }} · \${{ r.monto }} USD</span>
              <small *ngIf="r.tipoServicio === 'DESTINO'">Simulación, sin compra real; disponibilidad no confirmada.</small>
              <small *ngIf="r.respaldoCreadoEn">Respaldo: {{ r.respaldoCreadoEn | fechaEc:'fechaHora' }}</small>
            </div>
            <div class="booking-actions">
              <app-button variant="outline" size="sm" (pressed)="verDetalle.emit(r.id)">Detalle</app-button>
              <app-button variant="outline" size="sm" (pressed)="comprobarIntegridad.emit(r.id)">Integridad</app-button>
              <app-button
                *ngIf="r.estado !== 'CANCELADA'"
                variant="danger"
                size="sm"
                [loading]="cargandoCancelar"
                (pressed)="cancelarReserva.emit(r.id)"
              >
                Cancelar
              </app-button>
            </div>
            <div *ngIf="detalleReservaId === r.id" class="trip-detail">
              <div>
                <strong>Itinerario</strong>
                <span>{{ r.fechaSalida | fechaEc:'fecha' }} – {{ r.fechaRegreso | fechaEc:'fecha' }}</span>
              </div>
              <div>
                <strong>Servicio</strong>
                <span>{{ r.tipoServicio }} · {{ r.proveedor }}</span>
              </div>
              <div>
                <strong>Pasajeros ficticios</strong>
                <span>{{ (r.pasajeros || []).join(', ') }}</span>
              </div>
              <div>
                <strong>Copia creada</strong>
                <span>{{ r.respaldoCreadoEn | fechaEc:'fechaHora' }}</span>
              </div>
              <div *ngIf="resultadoIntegridad[r.id]">
                <strong>Integridad</strong>
                <span>{{ resultadoIntegridad[r.id].estado }}</span>
              </div>
              <div class="button-row">
                <app-button variant="danger" size="sm" (pressed)="simularRansomware.emit(r.id)">
                  Simular ransomware
                </app-button>
                <app-button variant="outline" size="sm" (pressed)="restaurarRansomware.emit(r.id)">
                  Restaurar copia demo
                </app-button>
              </div>
            </div>
          </article>
        </div>

        <app-empty-state
          *ngIf="!cargandoReservas && reservas.length === 0"
          icon="trips"
          message="Aún no tienes reservas, explora viajes."
          suggestion="Selecciona cualquier oferta en el catálogo para comenzar."
        >
          <app-button variant="primary" size="sm" (pressed)="navegar.emit('buscar')">
            Explorar viajes →
          </app-button>
        </app-empty-state>
      </app-card>
    </section>
  `,
  styles: [`
    .booking-form {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
      align-items: end;
      padding-bottom: 22px;
      margin-bottom: 8px;
      border-bottom: 1px solid var(--color-border-subtle);
    }
    .demo-booking-note { display: grid; grid-column: 1 / -1; gap: 3px; padding: 12px 14px; border: 1px solid var(--color-border-notice); border-radius: var(--radius-sm); background: var(--color-surface-notice); color: var(--color-text-secondary); font-size: var(--text-sm); }
    .demo-booking-note strong { color: var(--color-accent-text); }
    .passenger-field {
      grid-column: span 2;
    }
    .booking-submit-wrap {
      align-self: end;
    }
    .payment-box {
      margin: 20px 0;
      padding: 18px;
      background: var(--color-surface-notice);
      border-radius: var(--radius-md);
      border: 1px solid var(--color-border-notice);
    }
    .payment-box h3 {
      margin: 0 0 5px;
      font-size: var(--text-lg);
      color: var(--color-text-strong);
    }
    .payment-box .muted {
      margin: 4px 0 12px;
    }
    .otp-demo {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      background: var(--color-surface-lime-soft);
      border: 1px solid var(--color-border-notice);
      border-radius: var(--radius-sm);
      padding: 9px 13px;
      color: var(--color-accent-text);
      font-size: var(--text-xs);
      margin: 0 0 12px;
    }
    .otp-demo strong {
      font-size: 18px;
      letter-spacing: 3px;
      color: var(--color-text-strong);
    }
    .payment-form {
      display: flex;
      gap: 10px;
      align-items: flex-end;
      max-width: 480px;
    }
    .booking-list {
      margin-top: 12px;
    }
    .booking {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-4) 0;
      border-bottom: 1px solid var(--color-border-subtle);
    }
    .booking-icon {
      width: 34px;
      height: 34px;
      display: grid;
      place-items: center;
      border-radius: var(--radius-sm);
      background: var(--color-surface-lime-soft);
      color: var(--color-text-strong);
      flex: none;
    }
    .booking-main {
      display: grid;
      gap: 4px;
      min-width: 180px;
      flex: 1;
    }
    .booking-title-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .booking-main strong {
      font-size: var(--text-base);
      color: var(--color-text-strong);
    }
    .booking-main span,
    .booking-main small {
      font-size: var(--text-xs);
      color: var(--color-text-muted);
    }
    .booking-actions {
      display: flex;
      gap: 7px;
      flex-wrap: wrap;
    }
    .trip-detail {
      flex-basis: 100%;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      padding: 15px;
      margin-top: 8px;
      background: var(--color-surface-subtle);
      border-radius: var(--radius-sm);
      border: 1px solid var(--color-border-subtle);
    }
    .trip-detail > div:not(.button-row) {
      display: grid;
      gap: 3px;
    }
    .trip-detail strong {
      font-size: var(--text-2xs);
      color: var(--color-text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.6px;
    }
    .trip-detail span {
      font-size: var(--text-xs);
      color: var(--color-text-muted);
    }
    .trip-detail .button-row {
      grid-column: 1 / -1;
    }
    @media (max-width: 800px) {
      .booking-form {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 540px) {
      .booking-form {
        grid-template-columns: 1fr;
      }
      .passenger-field {
        grid-column: auto;
      }
      .payment-form {
        flex-direction: column;
        align-items: stretch;
      }
      .booking {
        align-items: flex-start;
      }
      .booking-actions {
        width: 100%;
      }
      .trip-detail {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class MisReservasTabComponent {
  readonly proveedoresTransporte = [
    'LATAM Ecuador', 'Avianca Ecuador', 'Aeroregional',
    'Cooperativa Loja', 'Flota Imbabura', 'Flota Pelileo',
    'Reina del Camino', 'Panamericana', 'Transportes Ecuador',
    'Cooperativa Baños', 'Transportes Occidentales', 'Trans Esmeraldas',
    'Libertad Peninsular'
  ];
  @Input({ required: true }) nuevaReserva!: NuevaReservaForm;
  @Input() pagoPendiente: PagoPendiente | null = null;
  @Input() codigoOtpPago = '';
  @Input() reservas: ReservaDto[] = [];
  @Input() detalleReservaId = '';
  @Input() resultadoIntegridad: Record<string, ResultadoIntegridad> = {};
  @Input() cargandoReservas = false;
  @Input() cargandoCrear = false;
  @Input() cargandoPago = false;
  @Input() cargandoCancelar = false;

  @Output() codigoOtpPagoChange = new EventEmitter<string>();
  @Output() crearReserva = new EventEmitter<void>();
  @Output() confirmarPago = new EventEmitter<void>();
  @Output() verDetalle = new EventEmitter<string>();
  @Output() comprobarIntegridad = new EventEmitter<string>();
  @Output() cancelarReserva = new EventEmitter<string>();
  @Output() simularRansomware = new EventEmitter<string>();
  @Output() restaurarRansomware = new EventEmitter<string>();
  @Output() navegar = new EventEmitter<PestanaPortal>();

  estadoLegible = etiquetaEstadoReserva;

  estadoBadgeVariant(estado: string): 'baja' | 'media' | 'critica' | 'neutral' {
    if (estado === 'CONFIRMADA') return 'baja';
    if (estado === 'PENDIENTE_PAGO') return 'media';
    if (estado === 'CANCELADA' || estado === 'COMPROMETIDA') return 'critica';
    return 'neutral';
  }
}
