import { afterNextRender, Component, HostListener, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from './services/api.service';
import { finalize } from 'rxjs';

type TipoServicio = 'VUELO' | 'HOTEL';
type PestanaPortal = 'inicio' | 'buscar' | 'reservas' | 'cuenta' | 'incidentes';
type ClaveCarga = 'ofertas' | 'registro' | 'login' | 'mfa' | 'reservas' | 'crearReserva' | 'pago' | 'cancelarReserva' | 'recuperacion' | 'restablecer' | 'logs' | 'sesiones' | 'cerrarSesiones';

interface OfertaViaje {
  id: string;
  tipoServicio: TipoServicio;
  destino: string;
  proveedor: string;
  salida: string;
  regreso: string;
  precio: number;
  descripcion: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnDestroy {
  pestanaActiva: 'auth' | PestanaPortal = 'auth';
  authOpen = false;
  menuMovilAbierto = false;
  mostrarResultadosPublicos = false;
  busquedaPublica = {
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
  confirmacionPendiente: { titulo: string; mensaje: string; confirmar: string; ejecutar: () => void } | null = null;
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
  usuarioActual: any = null;
  private ofertaPendiente: OfertaViaje | null = null;
  sesiones: any[] = [];
  mostrarTodasSesiones = false;
  pagoPendiente: { reservaId: string; codigoOtpSimulado: string } | null = null;
  codigoOtpPago = '';
  readonly minutosInactividad = 15;
  private temporizadorInactividad?: ReturnType<typeof setTimeout>;
  private temporizadorAvisoInactividad?: ReturnType<typeof setTimeout>;
  private temporizadorOtp?: ReturnType<typeof setInterval>;
  private ultimoPing = 0;
  private focoAntesDialogo: HTMLElement | null = null;

  private mensajeActual = '';
  error = '';
  cargando: Record<ClaveCarga, boolean> = {
    ofertas: false, registro: false, login: false, mfa: false, reservas: false, crearReserva: false,
    pago: false, cancelarReserva: false, recuperacion: false, restablecer: false, logs: false,
    sesiones: false, cerrarSesiones: false
  };
  private temporizadorMensaje?: ReturnType<typeof setTimeout>;
  reservas: any[] = [];
  detalleReservaId = '';
  nuevaReserva = {
    ofertaId: '',
    destino: '',
    monto: null as number | null,
    tipoServicio: 'VUELO' as TipoServicio,
    proveedor: '',
    fechaSalida: '',
    fechaRegreso: '',
    pasajerosTexto: 'Pasajero de prueba 1'
  };
  resultadoIntegridad: Record<string, any> = {};
  logs: any[] = [];
  filtroTipoLog = '';
  filtroFechaDesde = '';
  filtroFechaHasta = '';
  busquedaLog = '';
  paginaLog = 1;
  readonly eventosPorPagina = 10;
  filtroDestino = '';
  filtroTipoServicio: 'TODOS' | TipoServicio = 'TODOS';
  filtroFechaViaje = '';
  filtroFechaRegreso = '';
  filtroPrecioMaximo = 2000;
  ordenOfertas: 'precio' | 'fecha' = 'fecha';

  ofertasDemo: OfertaViaje[] = [];

  constructor(private api: ApiService) {
    afterNextRender(() => {
      this.cargando.ofertas = true;
      this.api.listarOfertas().pipe(finalize(() => this.cargando.ofertas = false)).subscribe({
        next: ofertas => this.ofertasDemo = ofertas,
        error: err => this.error = this.mensajeError(err, 'No se pudieron cargar las ofertas.')
      });
    });
  }

  get mensaje(): string {
    return this.mensajeActual;
  }

  set mensaje(valor: string) {
    this.mensajeActual = valor;
    if (this.temporizadorMensaje) clearTimeout(this.temporizadorMensaje);
    this.temporizadorMensaje = valor
      ? setTimeout(() => this.mensajeActual = '', 4500)
      : undefined;
  }

  ngOnDestroy(): void {
    this.detenerTemporizadorInactividad();
    this.detenerTemporizadorOtp();
    if (this.temporizadorMensaje) clearTimeout(this.temporizadorMensaje);
  }

  get ofertasFiltradas(): OfertaViaje[] {
    return this.ofertasDemo.filter(oferta =>
      this.coincideFiltrosCatalogo(oferta) && oferta.precio <= Number(this.filtroPrecioMaximo)
    ).sort((a, b) => this.ordenOfertas === 'precio'
      ? a.precio - b.precio
      : a.salida.localeCompare(b.salida));
  }

  get ofertasQueExcedenPrecio(): boolean {
    return this.ofertasDemo.some(oferta =>
      this.coincideFiltrosCatalogo(oferta) && oferta.precio > Number(this.filtroPrecioMaximo)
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

  get logsFiltrados(): any[] {
    const consulta = this.busquedaLog.trim().toLocaleLowerCase('es-EC');
    return this.logs.filter(log => {
      const fecha = String(log.fechaEvento || '').slice(0, 10);
      const texto = [
        this.etiquetaEvento(log.tipoEvento), log.tipoEvento, log.detalle,
        log.dispositivo, log.ipOrigen, this.etiquetaSeveridad(log.severidad)
      ].join(' ').toLocaleLowerCase('es-EC');
      return (!this.filtroTipoLog || log.tipoEvento === this.filtroTipoLog)
        && (!this.filtroFechaDesde || fecha >= this.filtroFechaDesde)
        && (!this.filtroFechaHasta || fecha <= this.filtroFechaHasta)
        && (!consulta || texto.includes(consulta));
    }).sort((a, b) => Date.parse(b.fechaEvento) - Date.parse(a.fechaEvento));
  }

  get logsPaginados(): any[] {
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

  get reservasProximas(): any[] {
    return this.reservas
      .filter(reserva => reserva.estado !== 'CANCELADA')
      .sort((a, b) => String(a.fechaSalida || '').localeCompare(String(b.fechaSalida || '')))
      .slice(0, 4);
  }

  get pagosPendientes(): number {
    return this.reservas.filter(reserva => reserva.estado === 'PENDIENTE_PAGO').length;
  }

  get alertasRecientes(): any[] {
    const alertas = this.logs
      .filter(log => log.severidad === 'CRITICA' || log.severidad === 'ALTA')
      .sort((a, b) => Date.parse(b.fechaEvento) - Date.parse(a.fechaEvento));
    const limite = Date.now() - 60 * 60 * 1000;
    const agrupadas = new Map<string, any[]>();
    for (const alerta of alertas) {
      if (Date.parse(alerta.fechaEvento) < limite) continue;
      const grupo = agrupadas.get(alerta.tipoEvento) || [];
      grupo.push(alerta);
      agrupadas.set(alerta.tipoEvento, grupo);
    }
    return [...agrupadas.entries()].slice(0, 4).map(([tipo, grupo]) => ({
      ...grupo[0],
      cantidad: grupo.length,
      resumen: this.resumenAlerta(tipo, grupo.length, grupo[0].fechaEvento)
    }));
  }

  get sesionesVisibles(): any[] {
    return this.mostrarTodasSesiones ? this.sesiones : this.sesiones.slice(0, 5);
  }

  etiquetaEvento(tipo: string): string {
    const etiquetas: Record<string, string> = {
      REGISTRO_USUARIO: 'Cuenta creada',
      LOGIN_EXITOSO: 'Inicio de sesión exitoso',
      INTENTO_FALLIDO: 'Contraseña incorrecta',
      INTENTO_ACCESO_BLOQUEADO: 'Intento de acceso bloqueado',
      BLOQUEO_CUENTA: 'Cuenta bloqueada temporalmente',
      MFA_GENERADO: 'Código de verificación generado',
      MFA_FALLIDO: 'Código de verificación incorrecto',
      MFA_EXPIRADO: 'Código de verificación vencido',
      PAGO_APROBADO_MFA: 'Pago aprobado con verificación',
      RESERVA_PENDIENTE_PAGO: 'Reserva pendiente de pago',
      RESERVA_CANCELADA: 'Reserva cancelada',
      ALERTA_PHISHING: 'Alerta de acceso sospechoso',
      SIMULACION_RANSOMWARE: 'Simulación de ransomware',
      RESTAURACION_RESPALDO: 'Reserva restaurada desde respaldo',
      CLAVE_RESTABLECIDA: 'Contraseña restablecida'
    };
    return etiquetas[tipo] || tipo.replaceAll('_', ' ').toLocaleLowerCase('es-EC')
      .replace(/(^|\s)\S/g, letra => letra.toLocaleUpperCase('es-EC'));
  }

  etiquetaSeveridad(severidad: string): string {
    const etiquetas: Record<string, string> = {
      BAJA: 'Baja',
      MEDIA: 'Media',
      ALTA: 'Alta',
      CRITICA: 'Crítica'
    };
    return etiquetas[severidad] || severidad;
  }

  claseSeveridad(severidad: string): string {
    return `severity-${String(severidad || '').toLocaleLowerCase('es-EC')}`;
  }

  dispositivoLegible(userAgent: string): string {
    const agente = userAgent || '';
    const navegador = /Edg\//.test(agente) ? 'Edge'
      : /Firefox\//.test(agente) ? 'Firefox'
        : /Chrome\//.test(agente) ? 'Chrome'
          : /Safari\//.test(agente) && !/Chrome\//.test(agente) ? 'Safari' : 'Navegador';
    const sistema = /Windows/.test(agente) ? 'Windows'
      : /Android/.test(agente) ? 'Android'
        : /iPhone|iPad|iOS/.test(agente) ? 'iOS'
          : /Mac OS/.test(agente) ? 'macOS'
            : /Linux/.test(agente) ? 'Linux' : '';
    return sistema ? `${navegador} en ${sistema}` : navegador;
  }

  etiquetaIp(ip: string): string {
    return ['::1', '0:0:0:0:0:0:0:1', '127.0.0.1'].includes(ip) ? 'Este equipo' : (ip || 'IP no disponible');
  }

  fechaRelativa(fecha: string): string {
    const minutos = Math.max(0, Math.floor((Date.now() - Date.parse(fecha)) / 60000));
    if (minutos < 1) return 'hace unos segundos';
    if (minutos < 60) return `hace ${minutos} min`;
    const horas = Math.floor(minutos / 60);
    if (horas < 24) return `hace ${horas} h`;
    return `hace ${Math.floor(horas / 24)} d`;
  }

  fechaExacta(fecha: string): string {
    const instante = new Date(fecha);
    if (Number.isNaN(instante.getTime())) return 'Fecha no disponible';
    return new Intl.DateTimeFormat('es-EC', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'America/Guayaquil'
    }).format(instante);
  }

  private resumenAlerta(tipo: string, cantidad: number, fecha: string): string {
    const termino = tipo === 'INTENTO_ACCESO_BLOQUEADO'
      ? cantidad > 1 ? 'intentos de acceso bloqueados' : 'intento de acceso bloqueado'
      : this.etiquetaEvento(tipo).toLocaleLowerCase('es-EC');
    return cantidad > 1
      ? `${cantidad} ${termino}, el último ${this.fechaRelativa(fecha)}`
      : `${this.etiquetaEvento(tipo)} · ${this.fechaRelativa(fecha)}`;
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
    }, (this.minutosInactividad - 1) * 60 * 1000);
    this.temporizadorInactividad = setTimeout(() => {
      this.cerrarSesionLocal();
      this.error = `Sesión cerrada tras ${this.minutosInactividad} minutos de inactividad.`;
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
  cerrarModalAcceso(): void {
    if (this.confirmacionPendiente) {
      this.cerrarConfirmacion();
      return;
    }
    if (this.menuMovilAbierto) {
      this.menuMovilAbierto = false;
      return;
    }
    if (!this.usuarioActual) this.cerrarAcceso();
  }

  @HostListener('document:keydown', ['$event'])
  atraparFocoDialogo(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;
    const dialogo = document.querySelector<HTMLElement>('.confirm-dialog, .auth-dialog');
    if (!dialogo) return;
    const elementos = Array.from(dialogo.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(elemento => elemento.offsetParent !== null);
    if (!elementos.length) return;
    const primero = elementos[0];
    const ultimo = elementos[elementos.length - 1];
    if (event.shiftKey && document.activeElement === primero) {
      event.preventDefault();
      ultimo.focus();
    } else if (!event.shiftKey && document.activeElement === ultimo) {
      event.preventDefault();
      primero.focus();
    }
  }

  abrirAcceso(): void {
    this.limpiarAlertas();
    this.focoAntesDialogo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!this.requiereMfa) {
      this.modoRegistro = false;
      this.modoRecuperacion = 'ninguno';
    }
    this.authOpen = true;
    this.enfocarDialogo('.auth-dialog');
  }

  cerrarAcceso(): void {
    this.authOpen = false;
    this.restaurarFoco();
  }

  irAInicio(): void {
    this.cerrarAcceso();
    if (this.usuarioActual) this.pestanaActiva = 'inicio';
  }

  buscarDesdePortada(): void {
    this.filtroDestino = this.busquedaPublica.destino.trim();
    this.filtroFechaViaje = this.busquedaPublica.salida;
    this.filtroFechaRegreso = this.busquedaPublica.regreso;
    this.filtroTipoServicio = 'TODOS';
    this.filtroPrecioMaximo = 2000;
    this.mostrarResultadosPublicos = true;
  }

  reservarOferta(oferta: OfertaViaje): void {
    if (this.usuarioActual) {
      this.seleccionarOferta(oferta);
      return;
    }

    this.ofertaPendiente = oferta;
    this.abrirAcceso();
    this.mensaje = 'Inicia sesión para continuar con esta oferta.';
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
    }, 1000);
  }

  get tiempoOtp(): string {
    const minutos = Math.floor(this.otpSecondsRestantes / 60).toString().padStart(2, '0');
    const segundos = (this.otpSecondsRestantes % 60).toString().padStart(2, '0');
    return `${minutos}:${segundos}`;
  }

  get requisitosPassword(): { etiqueta: string; cumple: boolean }[] {
    return [
      { etiqueta: '12 caracteres', cumple: this.password.length >= 12 },
      { etiqueta: 'Una mayúscula', cumple: /[A-Z]/.test(this.password) },
      { etiqueta: 'Una minúscula', cumple: /[a-z]/.test(this.password) },
      { etiqueta: 'Un número', cumple: /[0-9]/.test(this.password) },
      { etiqueta: 'Un símbolo', cumple: /[^A-Za-z0-9]/.test(this.password) }
    ];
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
    this.focoAntesDialogo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.confirmacionPendiente = { titulo, mensaje, confirmar, ejecutar };
    this.enfocarDialogo('.confirm-dialog');
  }

  cerrarConfirmacion(): void {
    this.confirmacionPendiente = null;
    this.restaurarFoco();
  }

  confirmarAccionDestructiva(): void {
    const ejecutar = this.confirmacionPendiente?.ejecutar;
    this.confirmacionPendiente = null;
    this.restaurarFoco();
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
    const pestanas: PestanaPortal[] = ['inicio', 'buscar', 'reservas', 'incidentes', 'cuenta'];
    const indice = pestanas.indexOf(this.pestanaActiva as PestanaPortal);
    const siguiente = event.key === 'ArrowRight' ? (indice + 1) % pestanas.length
      : event.key === 'ArrowLeft' ? (indice - 1 + pestanas.length) % pestanas.length
        : event.key === 'Home' ? 0
          : event.key === 'End' ? pestanas.length - 1 : -1;
    if (siguiente < 0) return;
    event.preventDefault();
    const pestana = pestanas[siguiente];
    this.activarPestana(pestana);
    setTimeout(() => document.getElementById(`tab-${pestana}`)?.focus(), 0);
  }

  private enfocarDialogo(selector: string): void {
    setTimeout(() => document.querySelector<HTMLElement>(`${selector} button, ${selector} input, ${selector} select`)?.focus(), 0);
  }

  private restaurarFoco(): void {
    const elemento = this.focoAntesDialogo;
    this.focoAntesDialogo = null;
    setTimeout(() => elemento?.focus(), 0);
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
    this.api.registrar(this.nombre, this.email, this.password).pipe(finalize(() => this.cargando.registro = false)).subscribe({
      next: () => {
        this.mensaje = 'Cuenta creada. Inicia sesión y confirma el código MFA.';
        this.modoRegistro = false;
        this.password = '';
        this.authSubmitted = false;
      },
      error: err => {
        this.authSubmitted = false;
        this.error = this.mensajeError(err, 'No se pudo completar el registro.');
      }
    });
  }

  iniciarSesion(): void {
    this.limpiarAlertas();
    this.authSubmitted = true;
    this.cargando.login = true;
    this.api.login(this.email, this.password).pipe(finalize(() => this.cargando.login = false)).subscribe({
      next: res => {
        this.requiereMfa = true;
        this.usuarioPendienteId = res.usuarioId;
        this.codigoOtpSimulado = res.codigoOtpSimulado || '';
        this.mensaje = res.mensaje || 'Ingresa el código OTP de 6 dígitos.';
        this.authSubmitted = false;
        this.iniciarTemporizadorOtp();
      },
      error: err => {
        this.authSubmitted = false;
        this.error = this.mensajeError(err, 'Error al iniciar sesión.');
      }
    });
  }

  confirmarMfa(): void {
    this.limpiarAlertas();
    this.codigoOtpError = '';
    this.cargando.mfa = true;
    this.api.verificarMfa(this.usuarioPendienteId, this.codigoOtpIngresado).pipe(finalize(() => this.cargando.mfa = false)).subscribe({
      next: res => {
        this.api.setSessionToken(res.token);
        this.usuarioActual = res;
        this.requiereMfa = false;
        this.authOpen = false;
        this.codigoOtpIngresado = '';
        this.codigoOtpSimulado = '';
        this.detenerTemporizadorOtp();
        const oferta = this.ofertaPendiente;
        this.ofertaPendiente = null;
        this.pestanaActiva = oferta ? 'reservas' : 'inicio';
        this.mensaje = `Sesión iniciada como ${res.nombre}.`;
        this.registrarActividad();
        this.cargarReservas();
        this.cargarLogs();
        this.cargarSesiones();
        if (oferta) this.seleccionarOferta(oferta);
      },
      error: err => {
        this.codigoOtpError = this.mensajeError(err, 'Código OTP inválido. Revisa los 6 dígitos e intenta otra vez.');
        this.error = this.codigoOtpError;
      }
    });
  }

  cerrarSesion(): void {
    this.api.cerrarSesion().subscribe({
      error: err => {
        if (err?.status !== 401) this.error = 'No se pudo confirmar el cierre de sesión en el servidor.';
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
    this.pagoPendiente = null;
    this.codigoOtpPago = '';
    this.requiereMfa = false;
    this.authOpen = false;
    this.pestanaActiva = 'auth';
    this.limpiarAlertas();
  }

  private expirarSesion(): void {
    this.cerrarSesionLocal();
    this.error = 'La sesión venció. Inicia sesión nuevamente.';
  }

  cargarReservas(): void {
    if (!this.usuarioActual?.usuarioId) return;
    this.cargando.reservas = true;
    this.api.listarReservas(this.usuarioActual.usuarioId).pipe(finalize(() => this.cargando.reservas = false)).subscribe({
      next: data => this.reservas = data,
      error: err => this.error = this.mensajeError(err, 'No se pudieron cargar las reservas.')
    });
  }

  seleccionarOferta(oferta: OfertaViaje): void {
    this.nuevaReserva = {
      ofertaId: oferta.id,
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

  agregarReserva(): void {
    if (!this.usuarioActual?.usuarioId) {
      this.error = 'Inicia sesión y valida el MFA para reservar.';
      return;
    }
    const pasajeros = this.nuevaReserva.pasajerosTexto.split(',').map(nombre => nombre.trim()).filter(Boolean);
    const payload = {
      ofertaId: this.nuevaReserva.ofertaId,
      destino: this.nuevaReserva.destino,
      tipoServicio: this.nuevaReserva.tipoServicio,
      proveedor: this.nuevaReserva.proveedor,
      fechaSalida: this.nuevaReserva.fechaSalida,
      fechaRegreso: this.nuevaReserva.fechaRegreso,
      pasajeros
    };
    this.limpiarAlertas();
    this.cargando.crearReserva = true;
    this.api.crearReserva(payload).pipe(finalize(() => this.cargando.crearReserva = false)).subscribe({
      next: res => {
        this.pagoPendiente = {
          reservaId: res.reserva.id,
          codigoOtpSimulado: res.codigoOtpSimulado || ''
        };
        this.mensaje = 'Reserva creada. Aprueba el pago con OTP antes de confirmarla.';
        this.codigoOtpPago = '';
        this.cargarReservas();
        this.cargarLogs();
      },
      error: err => this.error = this.mensajeError(err, 'Error al crear la reserva.')
    });
  }

  confirmarPago(): void {
    if (!this.pagoPendiente) return;
    this.limpiarAlertas();
    this.cargando.pago = true;
    this.api.confirmarPago(this.pagoPendiente.reservaId, this.codigoOtpPago).pipe(finalize(() => this.cargando.pago = false)).subscribe({
      next: () => {
        this.pagoPendiente = null;
        this.codigoOtpPago = '';
        this.mensaje = 'Pago aprobado con MFA. La reserva está confirmada.';
        this.cargarReservas();
        this.cargarLogs();
      },
      error: err => this.error = this.mensajeError(err, 'No se pudo aprobar el pago.')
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
    this.api.cancelarReserva(reservaId).pipe(finalize(() => this.cargando.cancelarReserva = false)).subscribe({
      next: () => {
        this.mensaje = 'Reserva cancelada. No se procesó ningún reembolso real.';
        this.detalleReservaId = '';
        this.cargarReservas();
        this.cargarLogs();
      },
      error: err => this.error = this.mensajeError(err, 'No se pudo cancelar la reserva.')
    });
  }

  comprobarIntegridad(reservaId: string): void {
    this.api.verificarIntegridad(reservaId).subscribe({
      next: resultado => this.resultadoIntegridad[reservaId] = resultado,
      error: err => this.error = this.mensajeError(err, 'No se pudo verificar la integridad.')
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
      },
      error: err => this.error = this.mensajeError(err, 'Error al simular phishing.')
    });
  }

  dispararRansomware(reservaId: string): void {
    this.api.simularRansomware(reservaId).subscribe({
      next: res => {
        this.mensaje = res.mensaje;
        this.cargarReservas();
        this.comprobarIntegridad(reservaId);
        this.cargarLogs();
      },
      error: err => this.error = this.mensajeError(err, 'Error al simular ransomware.')
    });
  }

  restaurarRansomware(reservaId: string): void {
    this.api.restaurarRansomware(reservaId).subscribe({
      next: res => {
        this.mensaje = res.mensaje;
        this.cargarReservas();
        this.comprobarIntegridad(reservaId);
        this.cargarLogs();
      },
      error: err => this.error = this.mensajeError(err, 'Error al restaurar reserva.')
    });
  }

  solicitarRecuperacion(): void {
    this.limpiarAlertas();
    this.authSubmitted = true;
    this.cargando.recuperacion = true;
    this.api.solicitarRecuperacion(this.correoRecuperacion).pipe(finalize(() => this.cargando.recuperacion = false)).subscribe({
      next: res => {
        this.codigoOtpRecuperacionDemo = res.codigoOtpSimulado || '';
        this.modoRecuperacion = 'restablecer';
        this.mensaje = res.mensaje;
        this.authSubmitted = false;
      },
      error: err => {
        this.authSubmitted = false;
        this.error = this.mensajeError(err, 'No se pudo solicitar la recuperación.');
      }
    });
  }

  restablecerClave(): void {
    this.limpiarAlertas();
    this.authSubmitted = true;
    this.cargando.restablecer = true;
    this.api.restablecerClave(this.correoRecuperacion, this.codigoRecuperacion, this.passwordNueva).pipe(finalize(() => this.cargando.restablecer = false)).subscribe({
      next: res => {
        this.modoRecuperacion = 'ninguno';
        this.email = this.correoRecuperacion;
        this.password = '';
        this.passwordNueva = '';
        this.codigoRecuperacion = '';
        this.codigoOtpRecuperacionDemo = '';
        this.mensaje = res.mensaje;
        this.authSubmitted = false;
      },
      error: err => {
        this.authSubmitted = false;
        this.error = this.mensajeError(err, 'No se pudo restablecer la contraseña.');
      }
    });
  }

  cargarLogs(): void {
    if (!this.usuarioActual) return;
    this.cargando.logs = true;
    this.api.listarLogs().pipe(finalize(() => this.cargando.logs = false)).subscribe({
      next: data => {
        this.logs = data;
        this.reiniciarPaginaLog();
      },
      error: err => this.error = this.mensajeError(err, 'No se pudo cargar la bitácora.')
    });
  }

  cargarSesiones(): void {
    this.cargando.sesiones = true;
    this.api.listarSesiones().pipe(finalize(() => this.cargando.sesiones = false)).subscribe({
      next: data => this.sesiones = data,
      error: err => this.error = this.mensajeError(err, 'No se pudo cargar la actividad de la cuenta.')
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
    this.api.cerrarOtrasSesiones().pipe(finalize(() => this.cargando.cerrarSesiones = false)).subscribe({
      next: res => {
        this.mensaje = res.mensaje;
        this.cargarSesiones();
      },
      error: err => this.error = this.mensajeError(err, 'No se pudieron cerrar las otras sesiones.')
    });
  }

  exportarBitacora(): void {
    const columnas = ['fechaEvento', 'tipoEvento', 'severidad', 'ipOrigen', 'dispositivo', 'detalle'];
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
