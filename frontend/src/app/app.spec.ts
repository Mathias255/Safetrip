import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { App } from './app';
import { ApiService } from './services/api.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [{
        provide: ApiService,
        useValue: {
          listarLogs: () => of([]),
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
});
