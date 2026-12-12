import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { App } from './app';
import { ApiService } from './services/api.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [{
        provide: ApiService,
        useValue: {
          listarOfertas: () => of([]),
          listarLogs: () => of({ content: [] }),
          listarReservas: () => of([]),
        },
      }],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should show the travel homepage before sign-in', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.travel-banner h1')?.textContent).toContain('Tu próxima aventura');
    expect(compiled.querySelector('[role="dialog"]')).toBeNull();
  });

  it('opens the sign-in modal from the homepage', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.login-open').click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.auth-panel h2')?.textContent).toContain('Inicia sesión');
  });

  it('filters public offers by the selected destination', () => {
    const app = TestBed.createComponent(App).componentInstance;
    app.ofertasDemo = [
      { id: 'vuelo-lima', tipoServicio: 'VUELO', destino: 'Lima, Perú', proveedor: 'Pacífico Airways', salida: '2027-02-08', regreso: '2027-02-12', precio: 360, descripcion: 'Vuelo demo' },
      { id: 'hotel-lima', tipoServicio: 'HOTEL', destino: 'Lima, Perú', proveedor: 'Costa Verde Demo', salida: '2027-02-08', regreso: '2027-02-12', precio: 460, descripcion: 'Hotel demo' },
      { id: 'vuelo-cusco', tipoServicio: 'VUELO', destino: 'Cusco, Perú', proveedor: 'Andes Air', salida: '2027-01-18', regreso: '2027-01-22', precio: 430, descripcion: 'Vuelo demo' },
    ];
    app.busquedaPublica.destino = 'Lima';

    app.buscarDesdePortada();

    expect(app.mostrarResultadosPublicos).toBe(true);
    expect(app.ofertasFiltradas.length).toBe(2);
    expect(app.ofertasFiltradas.every(oferta => oferta.destino.includes('Lima'))).toBe(true);
  });

  it('keeps the session active when returning to the dashboard home', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    app.usuarioActual = { usuarioId: 'demo-1', nombre: 'Ana Demo' };
    app.pestanaActiva = 'reservas';
    app.authOpen = true;

    app.irAInicio();

    expect(app.usuarioActual?.usuarioId).toBe('demo-1');
    expect(app.pestanaActiva).toBe('inicio');
    expect(app.authOpen).toBe(false);
  });

  it('presents readable event, severity, device and local address labels', () => {
    const app = TestBed.createComponent(App).componentInstance;

    expect(app.etiquetaEvento('LOGIN_EXITOSO')).toBe('Inicio de sesión exitoso');
    expect(app.etiquetaEvento('INTENTO_ACCESO_BLOQUEADO')).toBe('Intento de acceso bloqueado');
    expect(app.etiquetaSeveridad('CRITICA')).toBe('Crítica');
    expect(app.dispositivoLegible('Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36'))
      .toBe('Chrome en Windows');
    expect(app.etiquetaIp('0:0:0:0:0:0:0:1')).toBe('Este equipo');
  });

  it('updates password requirements as the user types', () => {
    const app = TestBed.createComponent(App).componentInstance;
    app.password = 'SafeTripReview2026!';

    expect(app.requisitosPassword.every(requisito => requisito.cumple)).toBe(true);
    app.password = 'weak';
    expect(app.requisitosPassword.filter(requisito => requisito.cumple).length).toBe(1);
  });

  it('does not execute destructive actions before confirmation', () => {
    const app = TestBed.createComponent(App).componentInstance;
    let executed = false;
    app.pedirConfirmacion('Cancelar reserva', 'Se cancelará.', 'Confirmar', () => executed = true);

    expect(executed).toBe(false);
    app.confirmarAccionDestructiva();
    expect(executed).toBe(true);
    expect(app.confirmacionPendiente).toBeNull();
  });

  it('dismisses success notices automatically while errors stay until closed', () => {
    vi.useFakeTimers();
    try {
      const app = TestBed.createComponent(App).componentInstance;
      app.mensaje = 'Reserva creada.';
      app.error = 'No se pudo cargar.';

      vi.advanceTimersByTime(4500);

      expect(app.mensaje).toBe('');
      expect(app.error).toBe('No se pudo cargar.');
      app.cerrarError();
      expect(app.error).toBe('');
    } finally {
      vi.useRealTimers();
    }
  });

  it('searches and paginates the filtered security log in groups of ten', () => {
    const app = TestBed.createComponent(App).componentInstance;
    app.logs = Array.from({ length: 12 }, (_, index) => ({
      tipoEvento: 'LOGIN_EXITOSO',
      severidad: 'BAJA',
      detalle: index === 0 ? 'Acceso desde Quito' : `Acceso de prueba ${index}`,
      fechaEvento: new Date(Date.UTC(2026, 11, 1, 0, index)).toISOString(),
    }));

    expect(app.logsPaginados).toHaveLength(10);
    app.cambiarPaginaLog(1);
    expect(app.logsPaginados).toHaveLength(2);
    app.busquedaLog = 'Quito';
    app.reiniciarPaginaLog();

    expect(app.logsFiltrados).toHaveLength(1);
    expect(app.logsPaginados[0].detalle).toBe('Acceso desde Quito');
  });

  it('sorts travel offers and suggests raising a restrictive maximum price', () => {
    const app = TestBed.createComponent(App).componentInstance;
    app.ofertasDemo = [
      { id: 'madrid', tipoServicio: 'VUELO', destino: 'Madrid', proveedor: 'Iberia', salida: '2027-03-10', regreso: '2027-03-18', precio: 890, descripcion: 'Vuelo' },
      { id: 'lima', tipoServicio: 'HOTEL', destino: 'Lima', proveedor: 'Costa Verde', salida: '2027-02-08', regreso: '2027-02-12', precio: 360, descripcion: 'Hotel' },
      { id: 'cusco', tipoServicio: 'VUELO', destino: 'Cusco', proveedor: 'Andes Air', salida: '2027-01-18', regreso: '2027-01-22', precio: 430, descripcion: 'Vuelo' },
    ];

    app.ordenOfertas = 'precio';
    expect(app.ofertasFiltradas.map(oferta => oferta.id)).toEqual(['lima', 'cusco', 'madrid']);
    app.filtroDestino = 'Cusco';
    app.filtroPrecioMaximo = 400;
    expect(app.ofertasFiltradas).toHaveLength(0);
    expect(app.ofertasQueExcedenPrecio).toBe(true);
  });

  it('blocks normal users from accessing the admin section', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    app.usuarioActual = { usuarioId: 'user-1', nombre: 'Ana Normal', rol: 'USER' };
    app.vistaAdmin = true;
    fixture.detectChanges();

    expect(app.esAdminAutenticado).toBe(false);
    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Apartado exclusivo para administradores');
    expect(text).toContain('no tienen acceso');
  });

  it('allows admin login through the dedicated admin endpoint', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    const api = TestBed.inject(ApiService) as any;
    api.loginAdmin = () => of({
      autenticado: true,
      usuarioId: 'admin-1',
      nombre: 'Alexis Administrador',
      email: 'admin-test@example.invalid',
      rol: 'ADMIN',
      token: 'admin-token'
    });
    api.adminResumen = () => of({ totalUsuarios: 3, totalReservas: 2, alertasCriticas: 1, alertasAltas: 1, sesionesActivas: 2 });
    api.adminListarUsuarios = () => of([]);
    api.adminListarLogs = () => of({ content: [] });
    api.adminListarReservas = () => of([]);
    api.setSessionToken = vi.fn();
    api.registrarActividad = () => of({ estado: 'ACTIVA' });

    app.iniciarSesionAdmin({ email: 'admin-test@example.invalid', password: 'fake-test-password' });
    fixture.detectChanges();

    expect(app.esAdminAutenticado).toBe(true);
    expect(app.vistaAdmin).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Control general de SafeTrip');
  });
});
