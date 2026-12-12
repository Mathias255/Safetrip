import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AdminResumenDto,
  AdminUsuarioDto,
  LogSeguridadDto,
  ReservaDto
} from '../models/safetrip.models';
import { FechaEcPipe } from '../pipes/fecha-ec.pipe';
import { BadgeComponent } from '../shared/components/badge/badge.component';
import { ButtonComponent } from '../shared/components/button/button.component';
import { CardComponent } from '../shared/components/card/card.component';
import { EmptyStateComponent } from '../shared/components/empty-state/empty-state.component';
import { FormFieldComponent } from '../shared/components/form-field/form-field.component';
import { ToastComponent } from '../shared/components/toast/toast.component';
import {
  claseSeveridad,
  dispositivoLegible,
  etiquetaEstadoReserva,
  etiquetaEvento,
  etiquetaIp,
  etiquetaSeveridad,
  fechaRelativa
} from '../utils/formatters';

export type AdminSubTab = 'usuarios' | 'logs' | 'reservas';

@Component({
  selector: 'app-admin-panel',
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
    ToastComponent
  ],
  template: `
    <section class="admin-section" aria-label="Apartado de administración">
      <!-- Bloqueo si un usuario normal intenta entrar al apartado admin -->
      <app-card *ngIf="usuarioNormalBloqueado" variant="panel">
        <div class="section-heading">
          <div>
            <p class="eyebrow">ACCESO RESTRINGIDO</p>
            <h2>Apartado exclusivo para administradores</h2>
          </div>
          <app-badge variant="critica">Sin permisos</app-badge>
        </div>
        <p class="muted">
          Tu cuenta tiene rol de usuario normal. Los usuarios normales no tienen acceso al panel ni a funciones de administración.
        </p>
        <div class="admin-actions-top">
          <app-button variant="primary" (pressed)="volverPortal.emit()">
            Volver al portal de viajes
          </app-button>
        </div>
      </app-card>

      <!-- Formulario exclusivo de inicio de sesión para administrador -->
      <div *ngIf="!usuarioNormalBloqueado && !esAdminAutenticado" class="admin-login-wrap">
        <app-card variant="panel">
          <div class="section-heading">
            <div>
              <p class="eyebrow">APARTADO ADMINISTRADOR</p>
              <h1>Ingreso administrativo</h1>
            </div>
            <app-badge variant="safe">Solo rol ADMIN</app-badge>
          </div>
          <p class="muted">
            Acceso exclusivo para el administrador de SafeTrip. Los usuarios normales no pueden ingresar en este apartado.
          </p>

          <app-toast
            *ngIf="errorAdmin"
            variant="error"
            [message]="errorAdmin"
            closeAriaLabel="Cerrar error"
            (dismissed)="cerrarErrorAdmin.emit()"
          ></app-toast>

          <form *ngIf="!usuarioMfaPendiente" class="admin-form" (ngSubmit)="submitLogin()">
            <app-form-field
              label="Correo de administrador"
              forId="admin-email"
              [invalid]="adminEmailInput.invalid && (adminEmailInput.touched || submitted)"
              [error]="adminEmailInput.invalid && (adminEmailInput.touched || submitted) ? 'Ingresa el correo de administrador.' : ''"
            >
              <input
                id="admin-email"
                #adminEmailInput="ngModel"
                class="st-input"
                [class.invalid]="adminEmailInput.invalid && (adminEmailInput.touched || submitted)"
                type="email"
                [(ngModel)]="email"
                name="adminEmail"
                required
                placeholder="correo@dominio.com"
                autocomplete="username"
              />
            </app-form-field>

            <app-form-field
              label="Contraseña de administrador"
              forId="admin-password"
              [invalid]="adminPassInput.invalid && (adminPassInput.touched || submitted)"
              [error]="adminPassInput.invalid && (adminPassInput.touched || submitted) ? 'Ingresa tu contraseña.' : ''"
            >
              <div class="password-control">
                <input
                  id="admin-password"
                  #adminPassInput="ngModel"
                  class="st-input"
                  [class.invalid]="adminPassInput.invalid && (adminPassInput.touched || submitted)"
                  [type]="mostrarPassword ? 'text' : 'password'"
                  [(ngModel)]="password"
                  name="adminPassword"
                  required
                  placeholder="••••••••••••"
                  autocomplete="current-password"
                />
                <button
                  type="button"
                  class="password-toggle"
                  [attr.aria-label]="mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                  (click)="mostrarPassword = !mostrarPassword"
                >
                  {{ mostrarPassword ? 'Ocultar' : 'Mostrar' }}
                </button>
              </div>
            </app-form-field>

            <app-button type="submit" variant="primary" [fullWidth]="true" [loading]="cargandoLogin">
              {{ cargandoLogin ? 'Verificando…' : 'Ingresar al panel admin' }}
              <span *ngIf="!cargandoLogin" aria-hidden="true">→</span>
            </app-button>
          </form>

          <form *ngIf="usuarioMfaPendiente" class="admin-form" (ngSubmit)="submitMfa()">
            <p class="muted">Ingresa el código de seis dígitos enviado para verificar el acceso.</p>
            <app-form-field label="Código MFA" forId="admin-mfa-code">
              <input id="admin-mfa-code" class="st-input" [(ngModel)]="codigoMfa" name="adminMfaCode"
                inputmode="numeric" autocomplete="one-time-code" maxlength="6" required />
            </app-form-field>
            <app-button type="submit" variant="primary" [fullWidth]="true" [loading]="cargandoLogin">Verificar código</app-button>
          </form>

          <div class="admin-back-link">
            <app-button variant="text" size="sm" (pressed)="volverPortal.emit()">
              ← Volver al portal de viajeros
            </app-button>
          </div>
        </app-card>
      </div>

      <!-- Panel completo de Administración -->
      <ng-container *ngIf="esAdminAutenticado">
        <div class="admin-header">
          <div>
            <p class="eyebrow">PANEL DE ADMINISTRACIÓN</p>
            <h1>Control general de SafeTrip</h1>
          </div>
          <div class="button-row">
            <app-button variant="outline" size="sm" [loading]="cargandoDatos" (pressed)="recargar.emit()">
              {{ cargandoDatos ? 'Actualizando…' : 'Actualizar datos' }}
            </app-button>
            <app-button variant="outline" size="sm" (pressed)="volverPortal.emit()">
              Ver portada
            </app-button>
          </div>
        </div>

        <div class="admin-metrics">
          <app-card variant="metric">
            <span class="metric-label">Usuarios registrados</span>
            <strong class="metric-value">{{ resumen?.totalUsuarios ?? usuarios.length }}</strong>
            <small class="metric-sub">Cuentas en MongoDB</small>
          </app-card>
          <app-card variant="metric">
            <span class="metric-label">Reservas globales</span>
            <strong class="metric-value">{{ resumen?.totalReservas ?? reservas.length }}</strong>
            <small class="metric-sub">Todos los usuarios</small>
          </app-card>
          <app-card variant="metric">
            <span class="metric-label">Alertas altas / críticas</span>
            <strong class="metric-value">{{ (resumen?.alertasCriticas ?? 0) + (resumen?.alertasAltas ?? 0) }}</strong>
            <small class="metric-sub">Incidentes detectados</small>
          </app-card>
          <app-card variant="metric">
            <span class="metric-label">Sesiones activas</span>
            <strong class="metric-value">{{ resumen?.sesionesActivas ?? 0 }}</strong>
            <small class="metric-sub">En todo el sistema</small>
          </app-card>
        </div>

        <nav class="admin-subtabs" role="tablist" aria-label="Secciones de administración">
          <button type="button" role="tab" [attr.aria-selected]="subTab === 'usuarios'" [class.active]="subTab === 'usuarios'" (click)="subTab = 'usuarios'">
            Usuarios ({{ usuarios.length }})
          </button>
          <button type="button" role="tab" [attr.aria-selected]="subTab === 'logs'" [class.active]="subTab === 'logs'" (click)="subTab = 'logs'">
            Bitácora global ({{ logs.length }})
          </button>
          <button type="button" role="tab" [attr.aria-selected]="subTab === 'reservas'" [class.active]="subTab === 'reservas'" (click)="subTab = 'reservas'">
            Reservas globales ({{ reservas.length }})
          </button>
        </nav>

        <app-card *ngIf="subTab === 'usuarios'" variant="panel">
          <div class="section-heading">
            <div>
              <p class="eyebrow">CONTROL DE ACCESO</p>
              <h2>Usuarios y roles</h2>
            </div>
            <app-badge variant="safe">RBAC activo</app-badge>
          </div>

          <div *ngIf="cargandoDatos" class="skeleton-list">
            <div *ngFor="let i of [1,2,3]" class="skeleton-row">
              <div class="skeleton skeleton-icon"></div>
              <div class="skeleton-copy"><div class="skeleton skeleton-line medium"></div><div class="skeleton skeleton-line short"></div></div>
            </div>
          </div>

          <div *ngIf="!cargandoDatos" class="admin-list">
            <article *ngFor="let u of usuarios" class="admin-row">
              <div class="admin-row-main">
                <div class="admin-row-title">
                  <strong>{{ u.nombre }}</strong>
                  <app-badge [variant]="u.rol === 'ADMIN' ? 'session' : 'neutral'">{{ u.rol }}</app-badge>
                  <app-badge [variant]="u.estadoCuenta === 'ACTIVA' ? 'baja' : 'critica'">{{ u.estadoCuenta }}</app-badge>
                </div>
                <small>{{ u.email }} · Intentos fallidos: {{ u.intentosFallidos }} · Registro: {{ u.creadoEn | fechaEc:'fechaHora' }}</small>
              </div>
              <div *ngIf="u.rol !== 'ADMIN'" class="admin-row-actions">
                <app-button
                  *ngIf="u.estadoCuenta === 'ACTIVA'"
                  variant="danger"
                  size="sm"
                  (pressed)="cambiarEstadoUsuario.emit({ usuario: u, estado: 'BLOQUEADA_ADMIN' })"
                >
                  Bloquear
                </app-button>
                <app-button
                  *ngIf="u.estadoCuenta !== 'ACTIVA'"
                  variant="outline"
                  size="sm"
                  (pressed)="cambiarEstadoUsuario.emit({ usuario: u, estado: 'ACTIVA' })"
                >
                  Activar
                </app-button>
              </div>
            </article>
            <app-empty-state *ngIf="usuarios.length === 0" icon="sessions" message="No hay usuarios registrados."></app-empty-state>
          </div>
        </app-card>

        <app-card *ngIf="subTab === 'logs'" variant="panel">
          <div class="section-heading">
            <div>
              <p class="eyebrow">AUDITORÍA DEL SISTEMA</p>
              <h2>Bitácora global</h2>
            </div>
            <app-badge variant="neutral">{{ logsFiltrados.length }} eventos</app-badge>
          </div>

          <div class="admin-filter-bar">
            <app-form-field label="Buscar en bitácora global" forId="admin-log-q">
              <input
                id="admin-log-q"
                class="st-input"
                type="search"
                [(ngModel)]="busquedaLogs"
                (ngModelChange)="paginaLogs = 1"
                placeholder="Evento, detalle, IP o dispositivo…"
              />
            </app-form-field>
          </div>

          <div *ngIf="!cargandoDatos" class="admin-list">
            <article *ngFor="let log of logsPaginados" class="admin-row">
              <div class="admin-row-main">
                <strong>{{ eventLabel(log.tipoEvento) }}</strong>
                <p class="admin-detail">{{ log.detalle }}</p>
                <small>
                  {{ deviceLabel(log.dispositivo || '') }} · {{ ipLabel(log.ipOrigen || '') }} ·
                  <time [attr.title]="log.fechaEvento | fechaEc:'fechaHora'">{{ relativeTime(log.fechaEvento) }}</time>
                </small>
              </div>
              <app-badge [variant]="severityVariant(log.severidad)">{{ severityLabel(log.severidad) }}</app-badge>
            </article>
            <app-empty-state *ngIf="logsFiltrados.length === 0" icon="logs" message="Sin eventos coincidentes."></app-empty-state>
          </div>

          <nav *ngIf="logsFiltrados.length > 10" class="admin-pagination" aria-label="Paginación de bitácora global">
            <app-button variant="outline" size="sm" [disabled]="paginaLogs === 1" (pressed)="paginaLogs = paginaLogs - 1">Anterior</app-button>
            <span>Página {{ paginaLogs }} de {{ totalPaginasLogs }}</span>
            <app-button variant="outline" size="sm" [disabled]="paginaLogs === totalPaginasLogs" (pressed)="paginaLogs = paginaLogs + 1">Siguiente</app-button>
          </nav>
        </app-card>

        <app-card *ngIf="subTab === 'reservas'" variant="panel">
          <div class="section-heading">
            <div>
              <p class="eyebrow">OPERACIÓN</p>
              <h2>Reservas globales</h2>
            </div>
            <app-badge variant="neutral">{{ reservas.length }} reservas</app-badge>
          </div>

          <div class="admin-list">
            <article *ngFor="let r of reservas" class="admin-row">
              <div class="admin-row-main">
                <div class="admin-row-title">
                  <strong>{{ r.destino }}</strong>
                  <app-badge [variant]="r.estado === 'CONFIRMADA' ? 'baja' : r.estado === 'PENDIENTE_PAGO' ? 'media' : 'critica'">
                    {{ estadoLabel(r.estado) }}
                  </app-badge>
                </div>
                <small>{{ r.codigoReserva }} · {{ r.tipoServicio }} · {{ r.proveedor }} · \${{ r.monto }} USD · Salida: {{ r.fechaSalida | fechaEc:'fecha' }}</small>
              </div>
            </article>
            <app-empty-state *ngIf="reservas.length === 0" icon="trips" message="No hay reservas registradas todavía."></app-empty-state>
          </div>
        </app-card>
      </ng-container>
    </section>
  `,
  styles: [`
    .admin-section { padding: 18px 0 28px; }
    .admin-login-wrap { max-width: 520px; margin: 20px auto; }
    .admin-form { display: grid; gap: 15px; margin-top: 18px; }
    .admin-back-link, .admin-actions-top { margin-top: 16px; }
    .password-control { position: relative; width: 100%; }
    .password-control input { padding-right: 80px; }
    .password-toggle {
      position: absolute; top: 50%; right: 8px; transform: translateY(-50%);
      border: 0; background: transparent; color: var(--color-text-secondary);
      font: inherit; font-size: var(--text-xs); font-weight: 700; cursor: pointer; padding: 4px 6px;
    }
    .admin-header { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; margin: 14px 0 18px; }
    .admin-header h1 { margin: 0; font-size: var(--text-2xl); color: var(--color-text-strong); }
    .admin-metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 18px; }
    .metric-label, .metric-sub { font-size: var(--text-xs); color: var(--color-text-muted); }
    .metric-value { font-size: var(--text-2xl); color: var(--color-text-strong); line-height: 1.1; }
    .admin-subtabs { display: flex; gap: 8px; border-bottom: 1px solid var(--color-border); margin-bottom: 18px; flex-wrap: wrap; }
    .admin-subtabs button {
      padding: 11px 14px; border: 0; border-bottom: 2px solid transparent; background: transparent;
      color: var(--color-text-muted); font: inherit; font-size: var(--text-sm); font-weight: 600; cursor: pointer;
    }
    .admin-subtabs button.active { color: var(--color-text-strong); border-bottom-color: var(--color-accent-strong); font-weight: 700; }
    .admin-filter-bar { margin-bottom: 14px; max-width: 420px; }
    .admin-list { display: grid; }
    .admin-row {
      display: flex; justify-content: space-between; align-items: center; gap: 12px;
      padding: 13px 0; border-top: 1px solid var(--color-border-subtle);
    }
    .admin-row-main { display: grid; gap: 4px; min-width: 0; flex: 1; }
    .admin-row-title { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .admin-row-main strong { font-size: var(--text-sm); color: var(--color-text-strong); }
    .admin-detail { margin: 0; font-size: var(--text-xs); color: var(--color-text-muted); }
    .admin-row-main small { font-size: var(--text-xs); color: var(--color-text-subtle); }
    .admin-pagination { display: flex; align-items: center; justify-content: center; gap: 14px; padding-top: 16px; font-size: var(--text-sm); color: var(--color-text-secondary); }
    @media (max-width: 820px) { .admin-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 560px) {
      .admin-header { flex-direction: column; align-items: flex-start; }
      .admin-metrics { grid-template-columns: 1fr; }
      .admin-row { flex-direction: column; align-items: flex-start; }
    }
  `]
})
export class AdminPanelComponent {
  @Input() esAdminAutenticado = false;
  @Input() usuarioNormalBloqueado = false;
  @Input() cargandoLogin = false;
  @Input() cargandoDatos = false;
  @Input() errorAdmin = '';
  @Input() usuarioMfaPendiente = '';
  @Input() resumen: AdminResumenDto | null = null;
  @Input() usuarios: AdminUsuarioDto[] = [];
  @Input() logs: LogSeguridadDto[] = [];
  @Input() reservas: ReservaDto[] = [];

  @Output() loginAdmin = new EventEmitter<{ email: string; password: string }>();
  @Output() verificarMfaAdmin = new EventEmitter<{ usuarioId: string; codigo: string }>();
  @Output() cerrarErrorAdmin = new EventEmitter<void>();
  @Output() recargar = new EventEmitter<void>();
  @Output() volverPortal = new EventEmitter<void>();
  @Output() cambiarEstadoUsuario = new EventEmitter<{ usuario: AdminUsuarioDto; estado: 'ACTIVA' | 'BLOQUEADA_ADMIN' }>();

  email = '';
  password = '';
  codigoMfa = '';
  mostrarPassword = false;
  submitted = false;
  subTab: AdminSubTab = 'usuarios';
  busquedaLogs = '';
  paginaLogs = 1;

  eventLabel = etiquetaEvento;
  deviceLabel = dispositivoLegible;
  ipLabel = etiquetaIp;
  relativeTime = fechaRelativa;
  severityLabel = etiquetaSeveridad;
  estadoLabel = etiquetaEstadoReserva;

  severityVariant(sev: string): 'baja' | 'media' | 'alta' | 'critica' {
    const key = claseSeveridad(sev).replace('severity-', '');
    if (key === 'media' || key === 'alta' || key === 'critica') return key;
    return 'baja';
  }

  get logsFiltrados(): LogSeguridadDto[] {
    const q = this.busquedaLogs.trim().toLocaleLowerCase('es-EC');
    if (!q) return this.logs;
    return this.logs.filter(l =>
      [this.eventLabel(l.tipoEvento), l.tipoEvento, l.detalle, l.ipOrigen, l.dispositivo, this.severityLabel(l.severidad)]
        .join(' ')
        .toLocaleLowerCase('es-EC')
        .includes(q)
    );
  }

  get totalPaginasLogs(): number {
    return Math.max(1, Math.ceil(this.logsFiltrados.length / 10));
  }

  get logsPaginados(): LogSeguridadDto[] {
    const inicio = (this.paginaLogs - 1) * 10;
    return this.logsFiltrados.slice(inicio, inicio + 10);
  }

  submitLogin(): void {
    this.submitted = true;
    if (!this.email.trim() || !this.password) return;
    this.loginAdmin.emit({ email: this.email.trim(), password: this.password });
  }

  submitMfa(): void {
    if (this.usuarioMfaPendiente && /^\d{6}$/.test(this.codigoMfa)) {
      this.verificarMfaAdmin.emit({ usuarioId: this.usuarioMfaPendiente, codigo: this.codigoMfa });
    }
  }
}
