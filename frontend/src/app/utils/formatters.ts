import { RequisitoPassword } from '../models/safetrip.models';

const MAPA_EVENTOS: Record<string, string> = {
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

const MAPA_ESTADOS_RESERVA: Record<string, string> = {
  PENDIENTE_PAGO: 'Pendiente de pago',
  CONFIRMADA: 'Confirmada',
  CANCELADA: 'Cancelada',
  COMPROMETIDA: 'Alterada en demo'
};

const MAPA_SEVERIDADES: Record<string, string> = {
  BAJA: 'Baja',
  MEDIA: 'Media',
  ALTA: 'Alta',
  CRITICA: 'Crítica'
};

export function etiquetaEvento(tipo: string): string {
  if (!tipo) return 'Evento de seguridad';
  return MAPA_EVENTOS[tipo] || tipo
    .replaceAll('_', ' ')
    .toLocaleLowerCase('es-EC')
    .replace(/(^|\s)\S/g, letra => letra.toLocaleUpperCase('es-EC'));
}

export function etiquetaEstadoReserva(estado: string): string {
  if (!estado) return 'Sin estado';
  return MAPA_ESTADOS_RESERVA[estado] || estado.replaceAll('_', ' ');
}

export function etiquetaSeveridad(severidad: string): string {
  return MAPA_SEVERIDADES[severidad] || severidad || 'Baja';
}

export function claseSeveridad(severidad: string): string {
  return `severity-${String(severidad || 'baja').toLocaleLowerCase('es-EC')}`;
}

export function dispositivoLegible(userAgent: string): string {
  const agente = userAgent || '';
  const navegador = /Edg\//.test(agente)
    ? 'Edge'
    : /Firefox\//.test(agente)
      ? 'Firefox'
      : /Chrome\//.test(agente)
        ? 'Chrome'
        : /Safari\//.test(agente) && !/Chrome\//.test(agente)
          ? 'Safari'
          : 'Navegador';
  const sistema = /Windows/.test(agente)
    ? 'Windows'
    : /Android/.test(agente)
      ? 'Android'
      : /iPhone|iPad|iOS/.test(agente)
        ? 'iOS'
        : /Mac OS/.test(agente)
          ? 'macOS'
          : /Linux/.test(agente)
            ? 'Linux'
            : '';
  return sistema ? `${navegador} en ${sistema}` : navegador;
}

export function etiquetaIp(ip: string): string {
  return ['::1', '0:0:0:0:0:0:0:1', '127.0.0.1'].includes(ip)
    ? 'Este equipo'
    : (ip || 'IP no disponible');
}

export function fechaRelativa(fecha: string): string {
  const timestamp = Date.parse(fecha);
  if (Number.isNaN(timestamp)) return 'hace un momento';
  const minutos = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutos < 1) return 'hace unos segundos';
  if (minutos < 60) return `hace ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `hace ${horas} h`;
  return `hace ${Math.floor(horas / 24)} d`;
}

function parseFecha(valor: string | Date | null | undefined): { date: Date; soloFecha: boolean } | null {
  if (!valor) return null;
  if (valor instanceof Date) {
    return Number.isNaN(valor.getTime()) ? null : { date: valor, soloFecha: false };
  }
  const texto = String(valor).trim();
  const matchSoloFecha = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
  if (matchSoloFecha) {
    const [, y, m, d] = matchSoloFecha;
    // Use midday UTC so America/Guayaquil (-05:00) keeps the exact calendar date
    return { date: new Date(Date.UTC(Number(y), Number(m) - 1, Number(d), 17, 0, 0)), soloFecha: true };
  }
  const instante = new Date(texto);
  return Number.isNaN(instante.getTime()) ? null : { date: instante, soloFecha: false };
}

export function formatearFechaEc(
  valor: string | Date | null | undefined,
  formato: 'fecha' | 'fechaHora' | 'diaMes' = 'fechaHora'
): string {
  const parsed = parseFecha(valor);
  if (!parsed) return 'Fecha no disponible';

  if (formato === 'diaMes') {
    return new Intl.DateTimeFormat('es-EC', {
      day: 'numeric',
      month: 'short',
      timeZone: 'America/Guayaquil'
    }).format(parsed.date);
  }

  if (formato === 'fecha' || parsed.soloFecha) {
    return new Intl.DateTimeFormat('es-EC', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'America/Guayaquil'
    }).format(parsed.date);
  }

  return new Intl.DateTimeFormat('es-EC', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'America/Guayaquil'
  }).format(parsed.date);
}

export function resumenAlerta(tipo: string, cantidad: number, fecha: string): string {
  const termino = tipo === 'INTENTO_ACCESO_BLOQUEADO'
    ? cantidad > 1 ? 'intentos bloqueados' : 'intento bloqueado'
    : etiquetaEvento(tipo).toLocaleLowerCase('es-EC');
  return cantidad > 1
    ? `${cantidad} ${termino}, el último ${fechaRelativa(fecha)}`
    : `${etiquetaEvento(tipo)} · ${fechaRelativa(fecha)}`;
}

export function evaluarRequisitosPassword(password: string): RequisitoPassword[] {
  return [
    { etiqueta: '12 caracteres', cumple: password.length >= 12 },
    { etiqueta: 'Una mayúscula', cumple: /[A-Z]/.test(password) },
    { etiqueta: 'Una minúscula', cumple: /[a-z]/.test(password) },
    { etiqueta: 'Un número', cumple: /[0-9]/.test(password) },
    { etiqueta: 'Un símbolo', cumple: /[^A-Za-z0-9]/.test(password) }
  ];
}

export function nivelFortalezaPassword(password: string): { porcentaje: number; etiqueta: string; nivel: 'debil' | 'media' | 'fuerte' } {
  if (!password) return { porcentaje: 0, etiqueta: 'Sin contraseña', nivel: 'debil' };
  const cumplidos = evaluarRequisitosPassword(password).filter(r => r.cumple).length;
  const porcentaje = Math.round((cumplidos / 5) * 100);
  if (cumplidos <= 2) return { porcentaje, etiqueta: 'Débil', nivel: 'debil' };
  if (cumplidos <= 4) return { porcentaje, etiqueta: 'Media', nivel: 'media' };
  return { porcentaje, etiqueta: 'Fuerte', nivel: 'fuerte' };
}
