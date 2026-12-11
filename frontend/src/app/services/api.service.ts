import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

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

  /* --- Admin: Gestión de viajes (ofertas) --- */
  crearOferta(oferta: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/ofertas`, oferta, this.opcionesAutorizadas());
  }

  actualizarOferta(id: string, oferta: any): Observable<any> {
    return this.http.put(`${this.baseUrl}/ofertas/${id}`, oferta, this.opcionesAutorizadas());
  }

  eliminarOferta(id: string): Observable<any> {
    return this.http.delete(`${this.baseUrl}/ofertas/${id}`, this.opcionesAutorizadas());
  }

  /* --- Admin: Reservas de todos los usuarios --- */
  listarTodasReservas(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/reservas`, this.opcionesAutorizadas());
  }

  /* --- Admin: Perfil de usuario --- */
  actualizarPerfil(usuarioId: string, nombre: string): Observable<any> {
    return this.http.patch(`${this.baseUrl}/usuarios/${usuarioId}/perfil`, { nombre }, this.opcionesAutorizadas());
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

  listarLogs(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/logs`, this.opcionesAutorizadas());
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

  private opcionesAutorizadas(): { headers: HttpHeaders } {
    return {
      headers: this.token
        ? new HttpHeaders({ Authorization: `Bearer ${this.token}` })
        : new HttpHeaders()
    };
  }
}