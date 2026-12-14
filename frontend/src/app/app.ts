import { afterNextRender, ChangeDetectorRef, Component, HostListener, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';
import { ApiService } from './services/api.service';
import {
  AdminResumenDto,
  AdminUsuarioDto,
  AlertaAgrupada,
  BusquedaPublica,
  ClaveCarga,
  ConfirmacionPendiente,
  DestinoViaje,
  FiltroTipoServicio,
  LogSeguridadDto,
  NuevaReservaForm,
  OfertaViaje,
  OrdenOfertas,
  PagoPendiente,
  PestanaPortal,
  RequisitoPassword,
  ReservaDto,
  ResultadoIntegridad,
  SesionSeguraDto,
  UsuarioAutenticado
} from './models/safetrip.models';
import {
  claseSeveridad as mapClaseSeveridad,
  dispositivoLegible as parseDispositivo,
  etiquetaEvento as mapEtiquetaEvento,
  etiquetaIp as mapEtiquetaIp,
  etiquetaSeveridad as mapEtiquetaSeveridad,
  evaluarRequisitosPassword,
  formatearFechaEc,
  nivelFortalezaPassword,
  resumenAlerta as buildResumenAlerta
} from './utils/formatters';
import { AdminPanelComponent } from './admin/admin-panel.component';
import { ButtonComponent } from './shared/components/button/button.component';
import { FormFieldComponent } from './shared/components/form-field/form-field.component';
import { ModalComponent } from './shared/components/modal/modal.component';
import { ToastComponent } from './shared/components/toast/toast.component';
import { BuscarViajesTabComponent } from './tabs/buscar-viajes-tab/buscar-viajes-tab.component';
import { MiCuentaTabComponent } from './tabs/mi-cuenta-tab/mi-cuenta-tab.component';
import { MisReservasTabComponent } from './tabs/mis-reservas-tab/mis-reservas-tab.component';
import { PortadaComponent } from './tabs/portada/portada.component';
import { ProveedoresTabComponent } from './tabs/proveedores-tab/proveedores-tab.component';
import { ResumenTabComponent } from './tabs/resumen-tab/resumen-tab.component';
import { SeguridadTabComponent } from './tabs/seguridad-tab/seguridad-tab.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ButtonComponent,
    FormFieldComponent,
    ModalComponent,
    ToastComponent,
    PortadaComponent,
    ProveedoresTabComponent,
    AdminPanelComponent,
    ResumenTabComponent,
    BuscarViajesTabComponent,
    MisReservasTabComponent,
    SeguridadTabComponent,
    MiCuentaTabComponent
  ],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnDestroy {
  pestanaActiva: 'auth' | PestanaPortal = 'auth';
  vistaAdmin = false;
  authOpen = false;
  menuMovilAbierto = false;
  temaOscuro = false;
  mostrarResultadosPublicos = false;

  busquedaPublica: BusquedaPublica = {
    origen: 'Quito (UIO)',
    destino: '',
    salida: '',
    regreso: '',
    pasajeros: 1
  };

  modoRegistro = false;
  mostrarPassword = false;
  mostrarPasswordNueva = false;
  authSubmitted = false;
  codigoOtpError = '';
  otpSecondsRestantes = 300;
  avisoInactividad = false;
  confirmacionPendiente: ConfirmacionPendiente | null = null;
  modoRecuperacion: 'ninguno' | 'solicitar' | 'restablecer' = 'ninguno';

  nombre = '';
  email = '';
  password = '';
  correoRecuperacion = '';
  codigoRecuperacion = '';
  passwordNueva = '';
  codigoOtpRecuperacionDemo = '';
  requiereMfa = false;
  usuarioPendienteId = '';
  codigoOtpSimulado = '';
  codigoOtpIngresado = '';
  usuarioActual: UsuarioAutenticado | null = null;
  private ofertaPendiente: OfertaViaje | null = null;
  private destinoPendiente: DestinoViaje | null = null;

  // Estado del apartado exclusivo de administración
  adminCargandoLogin = false;
  adminCargandoDatos = false;
  adminError = '';
  adminUsuarioMfaPendiente = '';
  adminResumen: AdminResumenDto | null = null;
  adminUsuarios: AdminUsuarioDto[] = [];
  adminDestinos: DestinoViaje[] = [];
  destinosPublicos: DestinoViaje[] = [];
  adminLogs: LogSeguridadDto[] = [];
  adminReservas: ReservaDto[] = [];

  sesiones: SesionSeguraDto[] = [];
  mostrarTodasSesiones = false;
  pagoPendiente: PagoPendiente | null = null;
  codigoOtpPago = '';

  readonly minutosInactividad = 15;
  private temporizadorInactividad?: ReturnType<typeof setTimeout>;
  private temporizadorAvisoInactividad?: ReturnType<typeof setTimeout>;
  private temporizadorOtp?: ReturnType<typeof setInterval>;
  private ultimoPing = 0;

  private mensajeActual = '';
  error = '';
  cargando: Record<ClaveCarga, boolean> = {
    ofertas: false,
    registro: false,
    login: false,
    mfa: false,
    reservas: false,
    crearReserva: false,
    pago: false,
    cancelarReserva: false,
    recuperacion: false,
    restablecer: false,
    logs: false,
    sesiones: false,
    cerrarSesiones: false
  };
  private temporizadorMensaje?: ReturnType<typeof setTimeout>;

  reservas: ReservaDto[] = [];
  detalleReservaId = '';
  nuevaReserva: NuevaReservaForm = {
    ofertaId: '',
    destino: '',
    monto: null,
    tipoServicio: 'VUELO',
    proveedor: '',
    fechaSalida: '',
    fechaRegreso: '',
    pasajerosTexto: 'Pasajero de prueba 1'
  };
  resultadoIntegridad: Record<string, ResultadoIntegridad> = {};

  logs: LogSeguridadDto[] = [];
  filtroTipoLog = '';
  filtroFechaDesde = '';
  filtroFechaHasta = '';
  busquedaLog = '';
  paginaLog = 1;
  readonly eventosPorPagina = 10;

  filtroDestino = '';
  filtroTipoServicio: FiltroTipoServicio = 'TODOS';
  filtroFechaViaje = '';
  filtroFechaRegreso = '';
  filtroPrecioMaximo = 2000;
  ordenOfertas: OrdenOfertas = 'fecha';

  ofertasDemo: OfertaViaje[] = [];

  constructor(private api: ApiService, private cdr: ChangeDetectorRef) {
    afterNextRender(() => {
      this.restaurarTema();
      if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
        this.vistaAdmin = true;
      }
      this.cargando.ofertas = true;
      this.api
        .listarOfertas()
        .pipe(finalize(() => {
          this.cargando.ofertas = false;
          this.cdr.markForCheck();
        }))
        .subscribe({
          next: ofertas => {
            this.ofertasDemo = ofertas;
            this.cdr.markForCheck();
          },
          error: err => {
            this.error = this.mensajeError(err, 'No se pudieron cargar las ofertas.');
            this.cdr.markForCheck();
          }
        });
      this.cargarDestinosPublicos();
    });
  }

  get esAdminAutenticado(): boolean {
    return (this.usuarioActual?.rol || '').toUpperCase() === 'ADMIN';
  }

  get mensaje(): string {
    return this.mensajeActual;
  }

  set mensaje(valor: string) {
    this.mensajeActual = valor;
    if (this.temporizadorMensaje) clearTimeout(this.temporizadorMensaje);
    this.temporizadorMensaje = valor
      ? setTimeout(() => {
          this.mensajeActual = '';
          this.cdr.markForCheck();
        }, 4500)
      : undefined;
  }

  ngOnDestroy(): void {
    this.detenerTemporizadorInactividad();
    this.detenerTemporizadorOtp();
    if (this.temporizadorMensaje) clearTimeout(this.temporizadorMensaje);
  }

  @HostListener('window:popstate')
  sincronizarRuta(): void {
    if (typeof window === 'undefined') return;
    this.vistaAdmin = window.location.pathname.startsWith('/admin');
  }

  abrirApartadoAdmin(): void {
    this.cerrarAcceso();
    this.adminError = '';
    this.vistaAdmin = true;
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin')) {
      window.history.pushState({}, '', '/admin');
    }
    if (this.esAdminAutenticado) {
      this.cargarDatosAdmin();
    }
  }

  volverAlPortal(): void {
    this.vistaAdmin = false;
    this.adminError = '';
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
      window.history.pushState({}, '', '/');
    }
    if (this.usuarioActual && !this.esAdminAutenticado && this.pestanaActiva === 'auth') {
      this.pestanaActiva = 'inicio';
    }
  }

  iniciarSesionAdmin(credenciales: { email: string; password: string }): void {
    this.adminError = '';
    this.limpiarAlertas();
    this.adminCargandoLogin = true;
    this.api
      .loginAdmin(credenciales.email, credenciales.password)
      .pipe(finalize(() => {
        this.adminCargandoLogin = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: res => {
          if (res.requiereMfa) {
            this.adminUsuarioMfaPendiente = res.usuarioId;
            this.mensaje = res.codigoOtpSimulado ? `Código de demostración: ${res.codigoOtpSimulado}` : res.mensaje;
            this.cdr.markForCheck();
            return;
          }
          this.api.setSessionToken(res.token);
          this.usuarioActual = res;
          this.vistaAdmin = true;
          this.mensaje = `Sesión de administrador iniciada como ${res.nombre}.`;
          this.registrarActividad();
          this.cargarDatosAdmin();
          this.cdr.markForCheck();
        },
        error: err => {
          this.adminError = err?.error?.error || this.mensajeError(err, 'Credenciales de administrador inválidas.');
          this.cdr.markForCheck();
        }
      });
  }

  verificarMfaAdmin(datos: { usuarioId: string; codigo: string }): void {
    this.adminCargandoLogin = true;
    this.api.verificarMfaAdmin(datos.usuarioId, datos.codigo).pipe(finalize(() => {
      this.adminCargandoLogin = false;
      this.cdr.markForCheck();
    })).subscribe({
      next: res => {
        this.adminUsuarioMfaPendiente = '';
        this.api.setSessionToken(res.token);
        this.usuarioActual = res;
        this.vistaAdmin = true;
        this.cargarDatosAdmin();
      },
      error: err => { this.adminError = err?.error?.error || 'No se pudo verificar el código.'; }
    });
  }

  cargarDatosAdmin(): void {
    if (!this.esAdminAutenticado) return;
    this.adminCargandoDatos = true;
    forkJoin({
      resumen: this.api.adminResumen(),
      usuarios: this.api.adminListarUsuarios(),
      logs: this.api.adminListarLogs(),
      reservas: this.api.adminListarReservas(),
      destinos: this.api.adminListarDestinos()
    })
      .pipe(finalize(() => {
        this.adminCargandoDatos = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: data => {
          this.adminResumen = data.resumen;
          this.adminUsuarios = data.usuarios;
          this.adminLogs = data.logs.content;
          this.adminReservas = data.reservas;
          this.adminDestinos = data.destinos;
          this.cdr.markForCheck();
        },
        error: err => {
          this.adminError = this.mensajeError(err, 'No se pudo cargar la información de administración.');
          this.cdr.markForCheck();
        }
      });
  }

  private cargarDestinosPublicos(): void {
    this.api.listarDestinos().subscribe({
      next: destinos => {
        this.destinosPublicos = destinos.filter(destino =>
          destino.pais.trim().toLocaleLowerCase('es-EC') === 'ecuador'
        );
        this.cdr.markForCheck();
      },
      error: () => { this.destinosPublicos = []; }
    });
  }

  guardarDestinoAdmin(destino: Partial<DestinoViaje>): void {
    this.adminError = '';
    this.adminCargandoDatos = true;
    this.api.adminGuardarDestino(destino).pipe(finalize(() => {
      this.adminCargandoDatos = false;
      this.cdr.markForCheck();
    })).subscribe({
      next: guardado => {
        this.mensaje = `Destino ${guardado.nombre} guardado.`;
        this.cargarDatosAdmin();
        this.cargarDestinosPublicos();
      },
      error: err => {
        this.adminError = this.mensajeError(err, 'No se pudo guardar el destino.');
        this.cdr.markForCheck();
      }
    });
  }

  eliminarDestinoAdmin(id: string): void {
    this.pedirConfirmacion('Eliminar destino', 'Se quitará este destino del catálogo y de MongoDB.', 'Eliminar destino', () => {
      this.adminCargandoDatos = true;
      this.api.adminEliminarDestino(id).pipe(finalize(() => {
        this.adminCargandoDatos = false;
        this.cdr.markForCheck();
      })).subscribe({
        next: () => {
          this.mensaje = 'Destino eliminado.';
          this.cargarDatosAdmin();
          this.cargarDestinosPublicos();
        },
        error: err => {
          this.adminError = this.mensajeError(err, 'No se pudo eliminar el destino.');
          this.cdr.markForCheck();
        }
      });
    });
  }

  cambiarEstadoUsuarioAdmin(evento: { usuario: AdminUsuarioDto; estado: 'ACTIVA' | 'BLOQUEADA_ADMIN' }): void {
    if (!this.esAdminAutenticado) return;
    const accionTexto = evento.estado === 'BLOQUEADA_ADMIN' ? 'Bloquear usuario' : 'Activar usuario';
    const detalleTexto = evento.estado === 'BLOQUEADA_ADMIN'
      ? `Se revocarán las sesiones de ${evento.usuario.email} y no podrá iniciar sesión.`
      : `Se habilitará nuevamente el acceso para ${evento.usuario.email}.`;

    this.pedirConfirmacion(accionTexto, detalleTexto, accionTexto, () => {
      this.api.adminCambiarEstadoUsuario(evento.usuario.id, evento.estado).subscribe({
        next: res => {
          this.mensaje = res.mensaje;
          this.cargarDatosAdmin();
          this.cdr.markForCheck();
        },
        error: err => {
          this.adminError = this.mensajeError(err, 'No se pudo actualizar el estado del usuario.');
          this.cdr.markForCheck();
        }
      });
    });
  }

  alternarTema(): void {
    this.temaOscuro = !this.temaOscuro;
    this.aplicarTema(this.temaOscuro);
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('safetrip_theme', this.temaOscuro ? 'dark' : 'light');
      } catch {
        // Ignore storage errors in restricted modes
      }
    }
  }

  private restaurarTema(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const guardado = localStorage.getItem('safetrip_theme');
      if (guardado === 'dark') {
        this.temaOscuro = true;
        this.aplicarTema(true);
      }
    } catch {
      // Ignore storage errors
    }
  }

  private aplicarTema(oscuro: boolean): void {
    if (typeof document === 'undefined') return;
    if (oscuro) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }

  get ofertasFiltradas(): OfertaViaje[] {
    return this.ofertasDemo
      .filter(oferta => this.coincideFiltrosCatalogo(oferta) && oferta.precio <= Number(this.filtroPrecioMaximo))
      .sort((a, b) => (this.ordenOfertas === 'precio' ? a.precio - b.precio : a.salida.localeCompare(b.salida)));
  }

  get ofertasQueExcedenPrecio(): boolean {
    return this.ofertasDemo.some(
      oferta => this.coincideFiltrosCatalogo(oferta) && oferta.precio > Number(this.filtroPrecioMaximo)
    );
  }

  private coincideFiltrosCatalogo(oferta: OfertaViaje): boolean {
    const destino = this.filtroDestino.trim().toLocaleLowerCase();
    return (!destino || oferta.destino.toLocaleLowerCase().includes(destino))
      && (this.filtroTipoServicio === 'TODOS' || oferta.tipoServicio === this.filtroTipoServicio)
      && (!this.filtroFechaViaje || oferta.salida >= this.filtroFechaViaje)
      && (!this.filtroFechaRegreso || oferta.regreso >= this.filtroFechaRegreso);
  }

  get ofertasDestacadas(): OfertaViaje[] {
    return this.ofertasFiltradas.slice(0, 3);
  }

  get logsFiltrados(): LogSeguridadDto[] {
    const consulta = this.busquedaLog.trim().toLocaleLowerCase('es-EC');
    return this.logs
      .filter(log => {
        const fecha = String(log.fechaEvento || '').slice(0, 10);
        const texto = [
          this.etiquetaEvento(log.tipoEvento),
          log.tipoEvento,
          log.detalle,
          log.dispositivo,
          log.ipOrigen,
          this.etiquetaSeveridad(log.severidad)
        ]
          .join(' ')
          .toLocaleLowerCase('es-EC');
        return (!this.filtroTipoLog || log.tipoEvento === this.filtroTipoLog)
          && (!this.filtroFechaDesde || fecha >= this.filtroFechaDesde)
          && (!this.filtroFechaHasta || fecha <= this.filtroFechaHasta)
          && (!consulta || texto.includes(consulta));
      })
      .sort((a, b) => Date.parse(b.fechaEvento) - Date.parse(a.fechaEvento));
  }

  get logsPaginados(): LogSeguridadDto[] {
    const inicio = (this.paginaLog - 1) * this.eventosPorPagina;
    return this.logsFiltrados.slice(inicio, inicio + this.eventosPorPagina);
  }

  get paginasLog(): number {
    return Math.max(1, Math.ceil(this.logsFiltrados.length / this.eventosPorPagina));
  }

  cambiarPaginaLog(delta: number): void {
    this.paginaLog = Math.min(this.paginasLog, Math.max(1, this.paginaLog + delta));
  }

  reiniciarPaginaLog(): void {
    this.paginaLog = 1;
  }

  get tiposLog(): string[] {
    return [...new Set(this.logs.map(log => log.tipoEvento).filter(Boolean))].sort();
  }

  get reservasProximas(): ReservaDto[] {
    return this.reservas
      .filter(reserva => reserva.estado !== 'CANCELADA')
      .sort((a, b) => String(a.fechaSalida || '').localeCompare(String(b.fechaSalida || '')))
      .slice(0, 4);
  }

  get pagosPendientes(): number {
    return this.reservas.filter(reserva => reserva.estado === 'PENDIENTE_PAGO').length;
  }

  get alertasRecientes(): AlertaAgrupada[] {
    const alertas = this.logs
      .filter(log => log.severidad === 'CRITICA' || log.severidad === 'ALTA')
      .sort((a, b) => Date.parse(b.fechaEvento) - Date.parse(a.fechaEvento));
    const limite = Date.now() - 60 * 60 * 1000;
    const agrupadas = new Map<string, LogSeguridadDto[]>();
    for (const alerta of alertas) {
      if (Date.parse(alerta.fechaEvento) < limite) continue;
      const grupo = agrupadas.get(alerta.tipoEvento) || [];
      grupo.push(alerta);
      agrupadas.set(alerta.tipoEvento, grupo);
    }
    return [...agrupadas.entries()].slice(0, 4).map(([tipo, grupo]) => ({
      ...grupo[0],
      cantidad: grupo.length,
      resumen: buildResumenAlerta(tipo, grupo.length, grupo[0].fechaEvento)
    }));
  }

  get sesionesVisibles(): SesionSeguraDto[] {
    return this.mostrarTodasSesiones ? this.sesiones : this.sesiones.slice(0, 5);
  }

  etiquetaEvento = mapEtiquetaEvento;
  etiquetaSeveridad = mapEtiquetaSeveridad;
  claseSeveridad = mapClaseSeveridad;
  dispositivoLegible = parseDispositivo;
  etiquetaIp = mapEtiquetaIp;

  fechaExacta(fecha: string): string {
    return formatearFechaEc(fecha, 'fechaHora');
  }

  @HostListener('document:mousemove')
  @HostListener('document:keydown')
  @HostListener('document:click')
  @HostListener('document:touchstart')
  @HostListener('document:wheel')
  registrarActividad(): void {
    if (!this.usuarioActual) return;
    this.detenerTemporizadorInactividad();
    this.avisoInactividad = false;
    this.temporizadorAvisoInactividad = setTimeout(() => {
      this.avisoInactividad = true;
      this.cdr.markForCheck();
    }, (this.minutosInactividad - 1) * 60 * 1000);
    this.temporizadorInactividad = setTimeout(() => {
      this.cerrarSesionLocal();
      this.error = `Sesión cerrada tras ${this.minutosInactividad} minutos de inactividad.`;
      this.cdr.markForCheck();
    }, this.minutosInactividad * 60 * 1000);

    if (Date.now() - this.ultimoPing > 4 * 60 * 1000) {
      this.ultimoPing = Date.now();
      this.api.registrarActividad().subscribe({
        error: err => {
          if (err?.status === 401) this.expirarSesion();
        }
      });
    }
  }

  @HostListener('document:keydown.escape')
  cerrarMenuAlEsc(): void {
    if (this.menuMovilAbierto) {
      this.menuMovilAbierto = false;
    }
  }

  abrirAcceso(): void {
    this.limpiarAlertas();
    if (!this.requiereMfa) {
      this.modoRegistro = false;
      this.modoRecuperacion = 'ninguno';
    }
    this.authOpen = true;
  }

  cerrarAcceso(): void {
    this.authOpen = false;
  }

  irAInicio(): void {
    this.cerrarAcceso();
    this.volverAlPortal();
    if (this.usuarioActual && !this.esAdminAutenticado) {
      this.pestanaActiva = 'inicio';
    }
  }

  buscarDesdePortada(): void {
    this.filtroDestino = this.busquedaPublica.destino.trim();
    this.mostrarResultadosPublicos = true;
    setTimeout(() => document.getElementById('destinos')?.scrollIntoView({ behavior: 'smooth' }), 0);
  }

  get destinosPublicosFiltrados(): DestinoViaje[] {
    const consulta = this.filtroDestino.trim().toLocaleLowerCase('es-EC');
    return this.destinosPublicos.filter(destino =>
      !consulta || `${destino.nombre} ${destino.pais} ${destino.descripcion}`
        .toLocaleLowerCase('es-EC').includes(consulta)
    );
  }

  get destinosBusquedaFiltrados(): DestinoViaje[] {
    return this.destinosPublicosFiltrados.filter(destino =>
      !destino.precio || destino.precio <= this.filtroPrecioMaximo
    );
  }

  reservarOferta(oferta: OfertaViaje): void {
    this.destinoPendiente = null;
    if (this.usuarioActual && !this.esAdminAutenticado) {
      this.seleccionarOferta(oferta);
      return;
    }

    this.ofertaPendiente = oferta;
    this.abrirAcceso();
    this.mensaje = 'Inicia sesión para continuar con esta oferta.';
  }

  reservarDestino(destino: DestinoViaje): void {
    if (!destino.precio || destino.precio <= 0) {
      this.mensaje = 'Este destino todavía no tiene un precio publicado.';
      return;
    }
    if (this.esAdminAutenticado) {
      this.error = 'La cuenta administradora no puede crear reservas.';
      return;
    }
    if (this.usuarioActual) {
      this.seleccionarDestino(destino);
      return;
    }
    this.ofertaPendiente = null;
    this.destinoPendiente = destino;
    this.abrirAcceso();
    this.mensaje = 'Inicia sesión para continuar con esta reserva.';
  }

  private detenerTemporizadorInactividad(): void {
    if (this.temporizadorInactividad) {
      clearTimeout(this.temporizadorInactividad);
      this.temporizadorInactividad = undefined;
    }
    if (this.temporizadorAvisoInactividad) {
      clearTimeout(this.temporizadorAvisoInactividad);
      this.temporizadorAvisoInactividad = undefined;
    }
  }

  private detenerTemporizadorOtp(): void {
    if (this.temporizadorOtp) {
      clearInterval(this.temporizadorOtp);
      this.temporizadorOtp = undefined;
    }
  }

  private iniciarTemporizadorOtp(): void {
    this.detenerTemporizadorOtp();
    this.codigoOtpError = '';
    this.otpSecondsRestantes = 300;
    this.temporizadorOtp = setInterval(() => {
      this.otpSecondsRestantes = Math.max(0, this.otpSecondsRestantes - 1);
      if (this.otpSecondsRestantes === 0) this.detenerTemporizadorOtp();
      this.cdr.markForCheck();
    }, 1000);
  }

  get tiempoOtp(): string {
    const minutos = Math.floor(this.otpSecondsRestantes / 60).toString().padStart(2, '0');
    const segundos = (this.otpSecondsRestantes % 60).toString().padStart(2, '0');
    return `${minutos}:${segundos}`;
  }

  get requisitosPassword(): RequisitoPassword[] {
    return evaluarRequisitosPassword(this.password);
  }

  get fortalezaPassword(): { porcentaje: number; etiqueta: string; nivel: 'debil' | 'media' | 'fuerte' } {
    return nivelFortalezaPassword(this.password);
  }

  mantenerSesionActiva(): void {
    this.registrarActividad();
  }

  volverAAcceso(): void {
    this.requiereMfa = false;
    this.codigoOtpIngresado = '';
    this.codigoOtpError = '';
    this.detenerTemporizadorOtp();
  }

  pedirConfirmacion(titulo: string, mensaje: string, confirmar: string, ejecutar: () => void): void {
    this.confirmacionPendiente = { titulo, mensaje, confirmar, ejecutar };
  }

  cerrarConfirmacion(): void {
    this.confirmacionPendiente = null;
  }

  confirmarAccionDestructiva(): void {
    const ejecutar = this.confirmacionPendiente?.ejecutar;
    this.confirmacionPendiente = null;
    ejecutar?.();
  }

  activarPestana(pestana: PestanaPortal): void {
    this.pestanaActiva = pestana;
    this.menuMovilAbierto = false;
    if (pestana === 'inicio') {
      this.cargarReservas();
      this.cargarLogs();
    } else if (pestana === 'reservas') {
      this.cargarReservas();
    } else if (pestana === 'incidentes') {
      this.cargarLogs();
    } else if (pestana === 'cuenta') {
      this.cargarSesiones();
      this.cargarLogs();
    }
  }

  navegarPestanas(event: KeyboardEvent): void {
    const pestanas: PestanaPortal[] = ['inicio', 'buscar', 'reservas', 'incidentes', 'proveedores', 'cuenta'];
    const indice = pestanas.indexOf(this.pestanaActiva as PestanaPortal);
    const siguiente = event.key === 'ArrowRight'
      ? (indice + 1) % pestanas.length
      : event.key === 'ArrowLeft'
        ? (indice - 1 + pestanas.length) % pestanas.length
        : event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? pestanas.length - 1
            : -1;
    if (siguiente < 0) return;
    event.preventDefault();
    const pestana = pestanas[siguiente];
    this.activarPestana(pestana);
    setTimeout(() => document.getElementById(`tab-${pestana}`)?.focus(), 0);
  }

  limpiarAlertas(): void {
    this.mensaje = '';
  }

  cerrarError(): void {
    this.error = '';
  }

  registrarUsuario(): void {
    this.limpiarAlertas();
    this.authSubmitted = true;
    this.cargando.registro = true;
    this.api
      .registrar(this.nombre, this.email, this.password)
      .pipe(finalize(() => {
        this.cargando.registro = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: () => {
          this.mensaje = 'Cuenta creada. Inicia sesión y confirma el código MFA.';
          this.modoRegistro = false;
          this.password = '';
          this.authSubmitted = false;
          this.cdr.markForCheck();
        },
        error: err => {
          this.authSubmitted = false;
          this.error = this.mensajeError(err, 'No se pudo completar el registro.');
          this.cdr.markForCheck();
        }
      });
  }

  iniciarSesion(): void {
    this.limpiarAlertas();
    this.authSubmitted = true;
    this.cargando.login = true;
    this.api
      .login(this.email, this.password)
      .pipe(finalize(() => {
        this.cargando.login = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: res => {
          this.requiereMfa = true;
          this.usuarioPendienteId = res.usuarioId;
          this.codigoOtpSimulado = res.codigoOtpSimulado || '';
          this.mensaje = res.mensaje || 'Ingresa el código OTP de 6 dígitos.';
          this.authSubmitted = false;
          this.iniciarTemporizadorOtp();
          this.cdr.markForCheck();
        },
        error: err => {
          this.authSubmitted = false;
          this.error = this.mensajeError(err, 'Error al iniciar sesión.');
          this.cdr.markForCheck();
        }
      });
  }

  confirmarMfa(): void {
    this.limpiarAlertas();
    this.codigoOtpError = '';
    this.cargando.mfa = true;
    this.api
      .verificarMfa(this.usuarioPendienteId, this.codigoOtpIngresado)
      .pipe(finalize(() => {
        this.cargando.mfa = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: res => {
          this.api.setSessionToken(res.token);
          this.usuarioActual = { ...res, rol: res.rol || 'USER' };
          this.requiereMfa = false;
          this.authOpen = false;
          this.codigoOtpIngresado = '';
          this.codigoOtpSimulado = '';
          this.detenerTemporizadorOtp();
          const oferta = this.ofertaPendiente;
          const destino = this.destinoPendiente;
          this.ofertaPendiente = null;
          this.destinoPendiente = null;
          this.pestanaActiva = oferta || destino ? 'reservas' : 'inicio';
          this.mensaje = `Sesión iniciada como ${res.nombre}.`;
          this.registrarActividad();
          this.cargarReservas();
          this.cargarLogs();
          this.cargarSesiones();
          if (destino) this.seleccionarDestino(destino);
          else if (oferta) this.seleccionarOferta(oferta);
          this.cdr.markForCheck();
        },
        error: err => {
          this.codigoOtpError = this.mensajeError(err, 'Código OTP inválido. Revisa los 6 dígitos e intenta otra vez.');
          this.error = this.codigoOtpError;
          this.cdr.markForCheck();
        }
      });
  }

  cerrarSesion(): void {
    this.api.cerrarSesion().subscribe({
      error: err => {
        if (err?.status !== 401) {
          this.error = 'No se pudo confirmar el cierre de sesión en el servidor.';
          this.cdr.markForCheck();
        }
      }
    });
    this.cerrarSesionLocal();
  }

  private cerrarSesionLocal(): void {
    this.detenerTemporizadorInactividad();
    this.detenerTemporizadorOtp();
    this.api.clearSessionToken();
    this.usuarioActual = null;
    this.ofertaPendiente = null;
    this.reservas = [];
    this.sesiones = [];
    this.adminResumen = null;
    this.adminUsuarios = [];
    this.adminLogs = [];
    this.adminReservas = [];
    this.pagoPendiente = null;
    this.codigoOtpPago = '';
    this.requiereMfa = false;
    this.authOpen = false;
    this.pestanaActiva = 'auth';
    this.limpiarAlertas();
    this.cdr.markForCheck();
  }

  private expirarSesion(): void {
    this.cerrarSesionLocal();
    this.error = 'La sesión venció. Inicia sesión nuevamente.';
  }

  cargarReservas(): void {
    if (!this.usuarioActual?.usuarioId) return;
    this.cargando.reservas = true;
    this.api
      .listarReservas(this.usuarioActual.usuarioId)
      .pipe(finalize(() => {
        this.cargando.reservas = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: data => {
          this.reservas = data;
          this.cdr.markForCheck();
        },
        error: err => {
          this.error = this.mensajeError(err, 'No se pudieron cargar las reservas.');
          this.cdr.markForCheck();
        }
      });
  }

  seleccionarOferta(oferta: OfertaViaje): void {
    this.nuevaReserva = {
      ofertaId: oferta.id,
      destinoId: '',
      destino: oferta.destino,
      monto: oferta.precio,
      tipoServicio: oferta.tipoServicio,
      proveedor: oferta.proveedor,
      fechaSalida: oferta.salida.slice(0, 10),
      fechaRegreso: oferta.regreso.slice(0, 10),
      pasajerosTexto: 'Pasajero de prueba 1'
    };
    this.pestanaActiva = 'reservas';
    this.mensaje = 'Oferta seleccionada. Revisa los datos de prueba antes de crear la reserva.';
  }

  seleccionarDestino(destino: DestinoViaje): void {
    this.nuevaReserva = {
      ofertaId: '',
      destinoId: destino.id,
      destino: `${destino.nombre}, ${destino.pais}`,
      monto: destino.precio ?? null,
      tipoServicio: 'DESTINO',
      proveedor: '',
      fechaSalida: '',
      fechaRegreso: '',
      pasajerosTexto: 'Pasajero de prueba 1'
    };
    this.pestanaActiva = 'reservas';
    this.mensaje = 'Elige las fechas y los pasajeros para reservar este destino.';
  }

  agregarReserva(): void {
    if (!this.usuarioActual?.usuarioId) {
      this.error = 'Inicia sesión y valida el MFA para reservar.';
      return;
    }
    const pasajeros = this.nuevaReserva.pasajerosTexto
      .split(',')
      .map(nombre => nombre.trim())
      .filter(Boolean);
    const payload = {
      ofertaId: this.nuevaReserva.ofertaId || null,
      destinoId: this.nuevaReserva.destinoId || null,
      destino: this.nuevaReserva.destino,
      tipoServicio: this.nuevaReserva.tipoServicio,
      proveedor: this.nuevaReserva.proveedor,
      fechaSalida: this.nuevaReserva.fechaSalida,
      fechaRegreso: this.nuevaReserva.fechaRegreso,
      pasajeros
    };
    this.limpiarAlertas();
    this.cargando.crearReserva = true;
    this.api
      .crearReserva(payload)
      .pipe(finalize(() => {
        this.cargando.crearReserva = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: res => {
          this.pagoPendiente = {
            reservaId: res.reserva.id,
            codigoOtpSimulado: res.codigoOtpSimulado || ''
          };
          this.mensaje = 'Reserva creada. Aprueba el pago con OTP antes de confirmarla.';
          this.codigoOtpPago = '';
          this.cargarReservas();
          this.cargarLogs();
          this.cdr.markForCheck();
        },
        error: err => {
          this.error = this.mensajeError(err, 'Error al crear la reserva.');
          this.cdr.markForCheck();
        }
      });
  }

  confirmarPago(): void {
    if (!this.pagoPendiente) return;
    this.limpiarAlertas();
    this.cargando.pago = true;
    this.api
      .confirmarPago(this.pagoPendiente.reservaId, this.codigoOtpPago)
      .pipe(finalize(() => {
        this.cargando.pago = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: () => {
          this.pagoPendiente = null;
          this.codigoOtpPago = '';
          this.mensaje = 'Pago aprobado con MFA. La reserva está confirmada.';
          this.cargarReservas();
          this.cargarLogs();
          this.cdr.markForCheck();
        },
        error: err => {
          this.error = this.mensajeError(err, 'No se pudo aprobar el pago.');
          this.cdr.markForCheck();
        }
      });
  }

  verDetalle(reservaId: string): void {
    this.detalleReservaId = this.detalleReservaId === reservaId ? '' : reservaId;
  }

  cancelarReserva(reservaId: string): void {
    this.pedirConfirmacion(
      'Cancelar reserva',
      'La reserva quedará cancelada. Esta demostración no procesa reembolsos.',
      'Sí, cancelar reserva',
      () => this.ejecutarCancelarReserva(reservaId)
    );
  }

  private ejecutarCancelarReserva(reservaId: string): void {
    this.cargando.cancelarReserva = true;
    this.api
      .cancelarReserva(reservaId)
      .pipe(finalize(() => {
        this.cargando.cancelarReserva = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: () => {
          this.mensaje = 'Reserva cancelada. No se procesó ningún reembolso real.';
          this.detalleReservaId = '';
          this.cargarReservas();
          this.cargarLogs();
          this.cdr.markForCheck();
        },
        error: err => {
          this.error = this.mensajeError(err, 'No se pudo cancelar la reserva.');
          this.cdr.markForCheck();
        }
      });
  }

  comprobarIntegridad(reservaId: string): void {
    this.api.verificarIntegridad(reservaId).subscribe({
      next: resultado => {
        this.resultadoIntegridad = { ...this.resultadoIntegridad, [reservaId]: resultado };
        this.cdr.markForCheck();
      },
      error: err => {
        this.error = this.mensajeError(err, 'No se pudo verificar la integridad.');
        this.cdr.markForCheck();
      }
    });
  }

  dispararPhishing(): void {
    this.pedirConfirmacion(
      'Simular acceso sospechoso',
      'La cuenta se bloqueará y se invalidarán sus sesiones activas y códigos OTP.',
      'Sí, simular alerta',
      () => this.ejecutarPhishing()
    );
  }

  private ejecutarPhishing(): void {
    const usuarioId = this.usuarioActual?.usuarioId;
    if (!usuarioId) return;
    this.api.simularPhishing(usuarioId).subscribe({
      next: res => {
        this.cerrarSesionLocal();
        this.mensaje = `${res.mensaje} Las sesiones y OTP pendientes fueron invalidados. Restablece tu contraseña para recuperar el acceso.`;
        this.cdr.markForCheck();
      },
      error: err => {
        this.error = this.mensajeError(err, 'Error al simular phishing.');
        this.cdr.markForCheck();
      }
    });
  }

  dispararRansomware(reservaId: string): void {
    this.api.simularRansomware(reservaId).subscribe({
      next: res => {
        this.mensaje = res.mensaje;
        this.cargarReservas();
        this.comprobarIntegridad(reservaId);
        this.cargarLogs();
        this.cdr.markForCheck();
      },
      error: err => {
        this.error = this.mensajeError(err, 'Error al simular ransomware.');
        this.cdr.markForCheck();
      }
    });
  }

  restaurarRansomware(reservaId: string): void {
    this.api.restaurarRansomware(reservaId).subscribe({
      next: res => {
        this.mensaje = res.mensaje;
        this.cargarReservas();
        this.comprobarIntegridad(reservaId);
        this.cargarLogs();
        this.cdr.markForCheck();
      },
      error: err => {
        this.error = this.mensajeError(err, 'Error al restaurar reserva.');
        this.cdr.markForCheck();
      }
    });
  }

  solicitarRecuperacion(): void {
    this.limpiarAlertas();
    this.authSubmitted = true;
    this.cargando.recuperacion = true;
    this.api
      .solicitarRecuperacion(this.correoRecuperacion)
      .pipe(finalize(() => {
        this.cargando.recuperacion = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: res => {
          this.codigoOtpRecuperacionDemo = res.codigoOtpSimulado || '';
          this.modoRecuperacion = 'restablecer';
          this.mensaje = res.mensaje;
          this.authSubmitted = false;
          this.cdr.markForCheck();
        },
        error: err => {
          this.authSubmitted = false;
          this.error = this.mensajeError(err, 'No se pudo solicitar la recuperación.');
          this.cdr.markForCheck();
        }
      });
  }

  restablecerClave(): void {
    this.limpiarAlertas();
    this.authSubmitted = true;
    this.cargando.restablecer = true;
    this.api
      .restablecerClave(this.correoRecuperacion, this.codigoRecuperacion, this.passwordNueva)
      .pipe(finalize(() => {
        this.cargando.restablecer = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: res => {
          this.modoRecuperacion = 'ninguno';
          this.email = this.correoRecuperacion;
          this.password = '';
          this.passwordNueva = '';
          this.codigoRecuperacion = '';
          this.codigoOtpRecuperacionDemo = '';
          this.mensaje = res.mensaje;
          this.authSubmitted = false;
          this.cdr.markForCheck();
        },
        error: err => {
          this.authSubmitted = false;
          this.error = this.mensajeError(err, 'No se pudo restablecer la contraseña.');
          this.cdr.markForCheck();
        }
      });
  }

  cargarLogs(): void {
    if (!this.usuarioActual) return;
    this.cargando.logs = true;
    this.api
      .listarLogs()
      .pipe(finalize(() => {
        this.cargando.logs = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: data => {
          this.logs = data.content;
          this.reiniciarPaginaLog();
          this.cdr.markForCheck();
        },
        error: err => {
          this.error = this.mensajeError(err, 'No se pudo cargar la bitácora.');
          this.cdr.markForCheck();
        }
      });
  }

  cargarSesiones(): void {
    this.cargando.sesiones = true;
    this.api
      .listarSesiones()
      .pipe(finalize(() => {
        this.cargando.sesiones = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: data => {
          this.sesiones = data;
          this.cdr.markForCheck();
        },
        error: err => {
          this.error = this.mensajeError(err, 'No se pudo cargar la actividad de la cuenta.');
          this.cdr.markForCheck();
        }
      });
  }

  cerrarOtrasSesiones(): void {
    this.pedirConfirmacion(
      'Cerrar las demás sesiones',
      'Los demás dispositivos tendrán que iniciar sesión de nuevo.',
      'Sí, cerrar sesiones',
      () => this.ejecutarCerrarOtrasSesiones()
    );
  }

  private ejecutarCerrarOtrasSesiones(): void {
    this.cargando.cerrarSesiones = true;
    this.api
      .cerrarOtrasSesiones()
      .pipe(finalize(() => {
        this.cargando.cerrarSesiones = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: res => {
          this.mensaje = res.mensaje;
          this.cargarSesiones();
          this.cdr.markForCheck();
        },
        error: err => {
          this.error = this.mensajeError(err, 'No se pudieron cerrar las otras sesiones.');
          this.cdr.markForCheck();
        }
      });
  }

  exportarBitacora(): void {
    const columnas: (keyof LogSeguridadDto)[] = [
      'fechaEvento',
      'tipoEvento',
      'severidad',
      'ipOrigen',
      'dispositivo',
      'detalle'
    ];
    const filas = this.logsFiltrados.map(log => columnas.map(columna => this.valorCsv(log[columna])).join(','));
    const csv = [columnas.join(','), ...filas].join('\r\n');
    const archivo = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' });
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(archivo);
    enlace.download = 'safetrip-bitacora-demo.csv';
    enlace.click();
    URL.revokeObjectURL(enlace.href);
  }

  private valorCsv(valor: unknown): string {
    let texto = String(valor ?? '').replace(/"/g, '""');
    if (/^[=+\-@]/.test(texto)) texto = `'${texto}`;
    return `"${texto}"`;
  }

  private mensajeError(error: any, fallback: string): string {
    if (error?.status === 401) {
      this.expirarSesion();
      return 'Sesión inválida o vencida. Inicia sesión nuevamente.';
    }
    if (error?.status === 404) {
      return 'No se encontró la ruta del backend. Inicia Spring Boot y vuelve a intentar.';
    }
    if (error?.status === 0) {
      return 'No hay conexión con el backend. Inicia Spring Boot y verifica que MongoDB esté activo.';
    }
    return error?.error?.error || fallback;
  }
}
