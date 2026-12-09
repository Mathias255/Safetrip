import { Component, HostListener, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from './services/api.service';

type TipoServicio = 'VUELO' | 'HOTEL';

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
  pestanaActiva: 'auth' | 'inicio' | 'buscar' | 'reservas' | 'cuenta' | 'incidentes' = 'auth';
  authOpen = false;
  mostrarResultadosPublicos = false;
  busquedaPublica = {
    origen: 'Quito (UIO)',
    destino: '',
    salida: '',
    regreso: '',
    pasajeros: 1
  };
  modoRegistro = false;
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
  pagoPendiente: { reservaId: string; codigoOtpSimulado: string } | null = null;
  codigoOtpPago = '';
  readonly minutosInactividad = 15;
  private temporizadorInactividad?: ReturnType<typeof setTimeout>;
  private ultimoPing = 0;

  mensaje = '';
  error = '';
  reservas: any[] = [];
  detalleReservaId = '';
  nuevaReserva = {
    codigoReserva: '',
    destino: '',
    monto: 0,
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
  filtroDestino = '';
  filtroTipoServicio: 'TODOS' | TipoServicio = 'TODOS';
  filtroFechaViaje = '';
  filtroFechaRegreso = '';
  filtroPrecioMaximo = 2000;

  readonly ofertasDemo: OfertaViaje[] = [
    { id: 'vuelo-cusco', tipoServicio: 'VUELO', destino: 'Cusco, Perú', proveedor: 'Andes Air', salida: '2027-01-18', regreso: '2027-01-22', precio: 430, descripcion: 'Vuelo ida y vuelta · equipaje de mano' },
    { id: 'hotel-cusco', tipoServicio: 'HOTEL', destino: 'Cusco, Perú', proveedor: 'Casa Andina Demo', salida: '2027-01-18', regreso: '2027-01-22', precio: 520, descripcion: '4 noches · desayuno incluido' },
    { id: 'vuelo-lima', tipoServicio: 'VUELO', destino: 'Lima, Perú', proveedor: 'Pacífico Airways', salida: '2027-02-08', regreso: '2027-02-12', precio: 360, descripcion: 'Vuelo ida y vuelta · tarifa demo' },
    { id: 'hotel-lima', tipoServicio: 'HOTEL', destino: 'Lima, Perú', proveedor: 'Costa Verde Demo', salida: '2027-02-08', regreso: '2027-02-12', precio: 460, descripcion: '4 noches · cancelación demo' },
    { id: 'vuelo-madrid', tipoServicio: 'VUELO', destino: 'Madrid, España', proveedor: 'Iberia Demo', salida: '2027-03-10', regreso: '2027-03-18', precio: 890, descripcion: 'Vuelo ida y vuelta · clase económica' },
    { id: 'hotel-madrid', tipoServicio: 'HOTEL', destino: 'Madrid, España', proveedor: 'Centro Madrid Demo', salida: '2027-03-10', regreso: '2027-03-18', precio: 760, descripcion: '8 noches · tarifa de demostración' }
  ];

  constructor(private api: ApiService) {}

  ngOnDestroy(): void {
    this.detenerTemporizadorInactividad();
  }

  get ofertasFiltradas(): OfertaViaje[] {
    const destino = this.filtroDestino.trim().toLocaleLowerCase();
    return this.ofertasDemo.filter(oferta =>
      (!destino || oferta.destino.toLocaleLowerCase().includes(destino))
      && (this.filtroTipoServicio === 'TODOS' || oferta.tipoServicio === this.filtroTipoServicio)
      && (!this.filtroFechaViaje || oferta.salida >= this.filtroFechaViaje)
      && (!this.filtroFechaRegreso || oferta.regreso >= this.filtroFechaRegreso)
      && oferta.precio <= Number(this.filtroPrecioMaximo)
    );
  }

  get ofertasDestacadas(): OfertaViaje[] {
    return this.ofertasFiltradas.slice(0, 3);
  }

  get logsFiltrados(): any[] {
    return this.logs.filter(log => {
      const fecha = String(log.fechaEvento || '').slice(0, 10);
      return (!this.filtroTipoLog || log.tipoEvento === this.filtroTipoLog)
        && (!this.filtroFechaDesde || fecha >= this.filtroFechaDesde)
        && (!this.filtroFechaHasta || fecha <= this.filtroFechaHasta);
    });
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
    return this.logs
      .filter(log => log.severidad === 'CRITICA' || log.severidad === 'ALTA')
      .slice(0, 4);
  }

  @HostListener('document:mousemove')
  @HostListener('document:keydown')
  @HostListener('document:click')
  @HostListener('document:touchstart')
  @HostListener('document:wheel')
  registrarActividad(): void {
    if (!this.usuarioActual) return;
    this.detenerTemporizadorInactividad();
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
    if (!this.usuarioActual) this.authOpen = false;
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
  }

  limpiarAlertas(): void {
    this.mensaje = '';
    this.error = '';
  }

  registrarUsuario(): void {
    this.limpiarAlertas();
    this.api.registrar(this.nombre, this.email, this.password).subscribe({
      next: () => {
        this.mensaje = 'Cuenta creada. Inicia sesión y confirma el código MFA.';
        this.modoRegistro = false;
        this.password = '';
      },
      error: err => this.error = this.mensajeError(err, 'No se pudo completar el registro.')
    });
  }

  iniciarSesion(): void {
    this.limpiarAlertas();
    this.api.login(this.email, this.password).subscribe({
      next: res => {
        this.requiereMfa = true;
        this.usuarioPendienteId = res.usuarioId;
        this.codigoOtpSimulado = res.codigoOtpSimulado || '';
        this.mensaje = res.mensaje || 'Ingresa el código OTP de 6 dígitos.';
      },
      error: err => this.error = this.mensajeError(err, 'Error al iniciar sesión.')
    });
  }

  confirmarMfa(): void {
    this.limpiarAlertas();
    this.api.verificarMfa(this.usuarioPendienteId, this.codigoOtpIngresado).subscribe({
      next: res => {
        this.api.setSessionToken(res.token);
        this.usuarioActual = res;
        this.requiereMfa = false;
        this.authOpen = false;
        this.codigoOtpIngresado = '';
        this.codigoOtpSimulado = '';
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
      error: err => this.error = this.mensajeError(err, 'Código MFA inválido.')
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
    this.api.listarReservas(this.usuarioActual.usuarioId).subscribe({
      next: data => this.reservas = data,
      error: err => this.error = this.mensajeError(err, 'No se pudieron cargar las reservas.')
    });
  }

  seleccionarOferta(oferta: OfertaViaje): void {
    this.nuevaReserva = {
      codigoReserva: `ST-${Date.now().toString().slice(-8)}`,
      destino: oferta.destino,
      monto: oferta.precio,
      tipoServicio: oferta.tipoServicio,
      proveedor: oferta.proveedor,
      fechaSalida: oferta.salida,
      fechaRegreso: oferta.regreso,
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
      codigoReserva: this.nuevaReserva.codigoReserva || `ST-${Date.now().toString().slice(-8)}`,
      destino: this.nuevaReserva.destino,
      monto: Number(this.nuevaReserva.monto),
      tipoServicio: this.nuevaReserva.tipoServicio,
      proveedor: this.nuevaReserva.proveedor,
      fechaSalida: this.fechaIso(this.nuevaReserva.fechaSalida),
      fechaRegreso: this.fechaIso(this.nuevaReserva.fechaRegreso),
      pasajeros
    };
    this.limpiarAlertas();
    this.api.crearReserva(payload).subscribe({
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
    this.api.confirmarPago(this.pagoPendiente.reservaId, this.codigoOtpPago).subscribe({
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
    this.api.cancelarReserva(reservaId).subscribe({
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
    this.api.solicitarRecuperacion(this.correoRecuperacion).subscribe({
      next: res => {
        this.codigoOtpRecuperacionDemo = res.codigoOtpSimulado || '';
        this.modoRecuperacion = 'restablecer';
        this.mensaje = res.mensaje;
      },
      error: err => this.error = this.mensajeError(err, 'No se pudo solicitar la recuperación.')
    });
  }

  restablecerClave(): void {
    this.limpiarAlertas();
    this.api.restablecerClave(this.correoRecuperacion, this.codigoRecuperacion, this.passwordNueva).subscribe({
      next: res => {
        this.modoRecuperacion = 'ninguno';
        this.email = this.correoRecuperacion;
        this.password = '';
        this.passwordNueva = '';
        this.codigoRecuperacion = '';
        this.codigoOtpRecuperacionDemo = '';
        this.mensaje = res.mensaje;
      },
      error: err => this.error = this.mensajeError(err, 'No se pudo restablecer la contraseña.')
    });
  }

  cargarLogs(): void {
    if (!this.usuarioActual) return;
    this.api.listarLogs().subscribe({
      next: data => this.logs = data,
      error: err => this.error = this.mensajeError(err, 'No se pudo cargar la bitácora.')
    });
  }

  cargarSesiones(): void {
    this.api.listarSesiones().subscribe({
      next: data => this.sesiones = data,
      error: err => this.error = this.mensajeError(err, 'No se pudo cargar la actividad de la cuenta.')
    });
  }

  cerrarOtrasSesiones(): void {
    this.api.cerrarOtrasSesiones().subscribe({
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

  private fechaIso(fecha: string): string | null {
    return fecha ? `${fecha}T00:00:00Z` : null;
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
