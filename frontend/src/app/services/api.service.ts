import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DestinoViaje } from '../models/safetrip.models';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private baseUrl = '/api';
  private token = '';

  constructor(private http: HttpClient) {}

  setSessionToken(token: string): void {
    this.token = token;
  }

  clearSessionToken(): void {
    this.token = '';
  }

  registrar(nombre: string, email: string, password: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/auth/registro`, { nombre, email, password });
  }

  login(email: string, password: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/auth/login`, { email, password });
  }

  loginAdmin(email: string, password: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/auth/admin/login`, { email, password });
  }

  verificarMfaAdmin(usuarioId: string, codigo: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/auth/admin/verificar-mfa`, { usuarioId, codigo });
  }

  verificarMfa(usuarioId: string, codigo: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/auth/verificar-mfa`, { usuarioId, codigo });
  }

  solicitarRecuperacion(email: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/auth/recuperar-clave`, { email });
  }

  restablecerClave(email: string, codigo: string, nuevaPassword: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/auth/restablecer-clave`, { email, codigo, nuevaPassword });
  }

  listarOfertas(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/ofertas`);
  }

  listarDestinos(): Observable<DestinoViaje[]> {
    return this.http.get<DestinoViaje[]>(`${this.baseUrl}/destinos`);
  }

  adminListarDestinos(): Observable<DestinoViaje[]> {
    return this.http.get<DestinoViaje[]>(`${this.baseUrl}/admin/destinos`, this.opcionesAutorizadas());
  }

  adminGuardarDestino(destino: Partial<DestinoViaje>): Observable<DestinoViaje> {
    const opciones = this.opcionesAutorizadas();
    return destino.id
      ? this.http.put<DestinoViaje>(`${this.baseUrl}/admin/destinos/${encodeURIComponent(destino.id)}`, destino, opciones)
      : this.http.post<DestinoViaje>(`${this.baseUrl}/admin/destinos`, destino, opciones);
  }

  adminEliminarDestino(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/admin/destinos/${encodeURIComponent(id)}`, this.opcionesAutorizadas());
  }

  listarReservas(usuarioId: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/reservas/usuario/${usuarioId}`, this.opcionesAutorizadas());
  }

  crearReserva(reserva: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/reservas`, reserva, this.opcionesAutorizadas());
  }

  confirmarPago(reservaId: string, codigo: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/reservas/${reservaId}/pago/confirmar`, { codigo }, this.opcionesAutorizadas());
  }

  cancelarReserva(reservaId: string): Observable<any> {
    return this.http.delete(`${this.baseUrl}/reservas/${reservaId}`, this.opcionesAutorizadas());
  }

  verificarIntegridad(reservaId: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/reservas/${reservaId}/integridad`, this.opcionesAutorizadas());
  }

  simularPhishing(usuarioId: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/incidentes/phishing/${usuarioId}`, {}, this.opcionesAutorizadas());
  }

  simularRansomware(reservaId: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/incidentes/ransomware/${reservaId}`, {}, this.opcionesAutorizadas());
  }

  restaurarRansomware(reservaId: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/incidentes/ransomware/${reservaId}/restaurar`, {}, this.opcionesAutorizadas());
  }

  listarLogs(page = 0, size = 50): Observable<{ content: any[] }> {
    return this.http.get<{ content: any[] }>(`${this.baseUrl}/logs?page=${page}&size=${size}`, this.opcionesAutorizadas());
  }

  listarSesiones(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/sesiones`, this.opcionesAutorizadas());
  }

  cerrarOtrasSesiones(): Observable<any> {
    return this.http.delete(`${this.baseUrl}/sesiones/otras`, this.opcionesAutorizadas());
  }

  cerrarSesion(): Observable<any> {
    return this.http.post(`${this.baseUrl}/sesiones/cerrar`, {}, this.opcionesAutorizadas());
  }

  registrarActividad(): Observable<any> {
    return this.http.post(`${this.baseUrl}/sesiones/actividad`, {}, this.opcionesAutorizadas());
  }

  adminResumen(): Observable<any> {
    return this.http.get(`${this.baseUrl}/admin/resumen`, this.opcionesAutorizadas());
  }

  adminListarUsuarios(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/admin/usuarios`, this.opcionesAutorizadas());
  }

  adminCambiarEstadoUsuario(usuarioId: string, estado: 'ACTIVA' | 'BLOQUEADA_ADMIN'): Observable<any> {
    return this.http.post(`${this.baseUrl}/admin/usuarios/${usuarioId}/estado`, { estado }, this.opcionesAutorizadas());
  }

  adminListarReservas(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/admin/reservas`, this.opcionesAutorizadas());
  }

  adminListarLogs(page = 0, size = 50): Observable<{ content: any[] }> {
    return this.http.get<{ content: any[] }>(`${this.baseUrl}/admin/logs?page=${page}&size=${size}`, this.opcionesAutorizadas());
  }

  private opcionesAutorizadas(): { headers: HttpHeaders } {
    return {
      headers: this.token
        ? new HttpHeaders({ Authorization: `Bearer ${this.token}` })
        : new HttpHeaders()
    };
  }
}
