export type TipoServicio = 'VUELO' | 'HOTEL' | 'DESTINO';
export type PestanaPortal = 'inicio' | 'buscar' | 'reservas' | 'cuenta' | 'incidentes' | 'proveedores' | 'admin';
export type ClaveCarga =
  | 'ofertas'
  | 'registro'
  | 'login'
  | 'mfa'
  | 'reservas'
  | 'crearReserva'
  | 'pago'
  | 'cancelarReserva'
  | 'recuperacion'
  | 'restablecer'
  | 'logs'
  | 'sesiones'
  | 'cerrarSesiones';

export type OrdenOfertas = 'precio' | 'fecha';
export type FiltroTipoServicio = 'TODOS' | TipoServicio;

export interface OfertaViaje {
  id: string;
  tipoServicio: TipoServicio;
  destino: string;
  proveedor: string;
  salida: string;
  regreso: string;
  precio: number;
  descripcion: string;
}

export interface DestinoViaje {
  id: string;
  nombre: string;
  pais: string;
  descripcion: string;
  precio?: number | null;
  imagenData?: string | null;
  imagenContentType?: string | null;
  activo: boolean;
}

export interface BusquedaPublica {
  origen: string;
  destino: string;
  salida: string;
  regreso: string;
  pasajeros: number;
}

export interface NuevaReservaForm {
  ofertaId: string;
  destinoId?: string;
  destino: string;
  monto: number | null;
  tipoServicio: TipoServicio;
  proveedor: string;
  fechaSalida: string;
  fechaRegreso: string;
  pasajerosTexto: string;
}

export interface ReservaDto {
  id: string;
  codigoReserva: string;
  usuarioId?: string;
  destino: string;
  tipoServicio: TipoServicio;
  proveedor: string;
  fechaSalida: string;
  fechaRegreso: string;
  pasajeros?: string[];
  monto: number;
  estado: string;
  respaldoCreadoEn?: string;
  actualizadoEn?: string;
}

export interface LogSeguridadDto {
  id?: string;
  tipoEvento: string;
  severidad: string;
  usuarioId?: string;
  ipOrigen?: string;
  dispositivo?: string;
  detalle?: string;
  fechaEvento: string;
}

export interface AlertaAgrupada extends LogSeguridadDto {
  cantidad: number;
  resumen: string;
}

export interface SesionSeguraDto {
  id: string;
  dispositivo: string;
  ipOrigen: string;
  ubicacionAproximada?: string;
  creadoEn?: string;
  ultimoAccesoEn: string;
  activa: boolean;
}

export interface UsuarioAutenticado {
  autenticado?: boolean;
  usuarioId: string;
  nombre: string;
  email?: string;
  rol?: 'USER' | 'ADMIN' | string;
  token?: string;
  sesionId?: string;
  expiraEn?: string;
  esAdmin?: boolean;
}

export interface AdminResumenDto {
  totalUsuarios: number;
  totalReservas: number;
  alertasCriticas: number;
  alertasAltas: number;
  sesionesActivas: number;
}

export interface AdminUsuarioDto {
  id: string;
  nombre: string;
  email: string;
  rol: string;
  estadoCuenta: string;
  intentosFallidos: number;
  creadoEn?: string;
}

export interface ConfirmacionPendiente {
  titulo: string;
  mensaje: string;
  confirmar: string;
  ejecutar: () => void;
}

export interface PagoPendiente {
  reservaId: string;
  codigoOtpSimulado: string;
}

export interface ResultadoIntegridad {
  reservaId?: string;
  integra?: boolean;
  estado: string;
}

export interface RequisitoPassword {
  etiqueta: string;
  cumple: boolean;
}
