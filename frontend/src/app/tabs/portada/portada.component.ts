import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BusquedaPublica, DestinoViaje } from '../../models/safetrip.models';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { ButtonComponent } from '../../shared/components/button/button.component';

@Component({
  selector: 'app-portada',
  standalone: true,
  imports: [CommonModule, FormsModule, EmptyStateComponent, ButtonComponent],
  template: `
    <section class="travel-home">
      <div class="travel-search" id="buscar">
        <form class="flight-search" (ngSubmit)="buscar.emit()">
          <label class="route-field">
            <span>Busca un lugar de Ecuador</span>
            <input type="search" [(ngModel)]="busquedaPublica.destino" name="destinoPublico" placeholder="¿A dónde quieres ir?" aria-label="Destino" />
          </label>
          <button type="submit" class="search-button">Buscar lugares <span aria-hidden="true">→</span></button>
        </form>
      </div>

      <section class="travel-banner" id="experiencia">
        <div class="banner-copy">
          <p class="eyebrow">VIAJA A TU MANERA</p>
          <h1>Tu próxima aventura<br /><span>empieza aquí.</span></h1>
          <p>Descubre los lugares de Ecuador que se publican en SafeTrip y planea tu próxima visita.</p>
          <a class="banner-button" href="#destinos">Explorar lugares <span aria-hidden="true">→</span></a>
        </div>
        <div class="banner-art" aria-label="Ilustración de una ruta de viaje">
          <span class="sun-disc"></span>
          <span class="mountain mountain-back"></span>
          <span class="mountain mountain-front"></span>
          <span class="flight-path">✈</span>
          <span class="banner-stamp">VIAJA<br />SEGURO</span>
        </div>
      </section>

      <div class="demo-notice">
        <strong>Simulación, sin compra real</strong>
        <span>Precios y proveedores son demostrativos; las rutas, horarios y disponibilidad no están confirmados.</span>
      </div>

      <section class="public-destinations" id="destinos">
        <div class="public-section-heading">
          <div><p class="eyebrow">ECUADOR</p><h2>{{ mostrarResultados ? 'Resultados de búsqueda' : 'Lugares para conocer' }}</h2></div>
        </div>
        <div class="destination-grid" *ngIf="destinos.length; else destinosVacios">
          <article class="destination-card" *ngFor="let destino of destinos">
            <img *ngIf="destino.imagenData" [src]="destino.imagenData" [alt]="'Foto de ' + destino.nombre" />
            <div class="destination-card-copy">
              <p class="eyebrow">{{ destino.pais }}</p>
              <h3>{{ destino.nombre }}</h3>
              <p>{{ destino.descripcion }}</p>
              <div class="destination-booking" *ngIf="destino.precio && destino.precio > 0; else precioPendiente">
                <strong>\${{ destino.precio }} <small>USD simulado · sin compra real</small></strong>
                <app-button variant="primary" size="sm" (pressed)="reservarDestino.emit(destino)">Reservar</app-button>
              </div>
              <ng-template #precioPendiente><small class="destination-price-pending">Precio por definir</small></ng-template>
            </div>
          </article>
        </div>
        <ng-template #destinosVacios>
          <app-empty-state icon="search" message="Aún no hay lugares de Ecuador publicados." suggestion="Los destinos nuevos aparecerán aquí cuando el administrador los cree." />
        </ng-template>
      </section>

      <div class="travel-benefits">
        <article><span>01</span><div><strong>Explora Ecuador</strong><small>Conoce los lugares publicados en SafeTrip.</small></div></article>
        <article><span>02</span><div><strong>Reserva con seguridad</strong><small>El acceso y el pago se verifican con MFA.</small></div></article>
        <article><span>03</span><div><strong>Planifica tu viaje</strong><small>Consulta tus reservas desde tu cuenta.</small></div></article>
      </div>
    </section>
  `,
  styles: [`
    .travel-home { padding: 12px 0 25px; }
    .public-destinations { margin: 24px 0; }
    .destination-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
    .destination-card { overflow: hidden; border: 1px solid var(--color-border); border-radius: var(--radius-lg); background: var(--color-surface); box-shadow: var(--shadow-sm); }
    .destination-card > img { display: block; width: 100%; height: 180px; object-fit: cover; background: var(--color-surface-subtle); }
    .destination-card-copy { padding: 15px; }
    .destination-card-copy .eyebrow { margin-bottom: 4px; }
    .destination-card-copy h3 { margin: 0 0 7px; color: var(--color-text-strong); font-size: var(--text-lg); }
    .destination-card-copy > p:last-child { margin: 0; color: var(--color-text-muted); }
    .destination-booking { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 14px; }
    .destination-booking strong { display: grid; color: var(--color-text-strong); font-size: var(--text-lg); }
    .destination-booking small, .destination-price-pending { color: var(--color-text-muted); font-size: var(--text-xs); font-weight: 500; }
    .destination-price-pending { display: block; margin-top: 12px; }
    .travel-search {
      padding: 20px 22px 22px;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-xl);
      background: var(--color-surface);
      box-shadow: var(--shadow-md);
    }
    .search-modes { display: flex; align-items: center; gap: 6px; margin-bottom: 16px; }
    .search-modes span { padding: 8px 14px; border-radius: var(--radius-pill); color: var(--color-text-muted); font-size: var(--text-xs); }
    .search-modes .mode-selected { background: var(--color-surface-lime-soft); color: var(--color-accent-text); font-weight: 700; }
    .flight-search {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      max-width: 720px;
      align-items: stretch;
      gap: 8px;
    }
    .flight-search label {
      display: flex; min-width: 0; flex-direction: column; justify-content: center; gap: 4px;
      padding: 8px 11px; border: 1px solid var(--color-border-input); border-radius: var(--radius-sm);
      background: var(--color-surface-input);
    }
    .flight-search label:focus-within { border-color: var(--color-accent-strong); box-shadow: 0 0 0 3px rgba(217, 243, 106, 0.25); }
    .flight-search label > span { color: var(--color-text-muted); font-size: var(--text-2xs); font-weight: 600; }
    .flight-search input, .flight-search select { width: 100%; min-width: 0; padding: 0; border: 0; outline: 0; background: transparent; color: var(--color-text); font: inherit; font-size: var(--text-sm); }
    .route-swap { display: grid; place-items: center; color: var(--color-text-muted); font-size: 21px; }
    .search-button {
      align-self: stretch; padding: 0 20px; border: 0; border-radius: var(--radius-pill);
      background: var(--color-primary); color: var(--color-primary-contrast); font: inherit; font-size: var(--text-base); font-weight: 700; cursor: pointer; white-space: nowrap;
    }
    .search-button:hover { background: var(--color-primary-hover); }
    .search-button span { padding-left: 7px; color: var(--color-primary-ink-accent); }
    .travel-banner { display: grid; grid-template-columns: 1.05fr 0.95fr; min-height: 290px; margin: 24px 0 17px; overflow: hidden; border-radius: var(--radius-xl); background: #1f2723; }
    .banner-copy { position: relative; z-index: 1; align-self: center; margin: 20px 0 20px 20px; padding: 30px 28px; border-radius: var(--radius-lg); background: linear-gradient(140deg, #1d2622, #26342d); color: #ffffff; }
    .banner-copy .eyebrow { color: #b4d946; }
    .banner-copy h1 { margin: 0; color: #ffffff; font-size: var(--text-hero); line-height: 1.08; letter-spacing: -1.6px; }
    .banner-copy h1 span { color: #d9f36a; }
    .banner-copy > p:not(.eyebrow) { max-width: 400px; margin: 13px 0 20px; color: #dce4df; font-size: var(--text-base); line-height: 1.6; }
    .banner-button { display: inline-flex; align-items: center; gap: 18px; padding: 12px 17px; border-radius: var(--radius-pill); background: #ffffff; color: #19352f; text-decoration: none; font-size: var(--text-sm); font-weight: 700; }
    .banner-button:hover { background: #d9f36a; }
    .banner-art { position: relative; min-height: 290px; overflow: hidden; background: linear-gradient(155deg, #f3d09a 0%, #d19e65 47%, #899d7a 100%); }
    .sun-disc { position: absolute; top: 17%; right: 22%; width: 68px; height: 68px; border-radius: var(--radius-full); background: #ffe5a7; }
    .mountain { position: absolute; right: -12%; bottom: -1px; width: 125%; height: 72%; clip-path: polygon(0 100%, 25% 24%, 42% 71%, 60% 7%, 100% 100%); background: #829477; }
    .mountain-back { right: 17%; width: 110%; height: 61%; clip-path: polygon(0 100%, 35% 18%, 56% 76%, 77% 12%, 100% 100%); background: #a2a27d; }
    .mountain-front { background: linear-gradient(150deg, #617a68, #334f43); }
    .flight-path { position: absolute; top: 34%; right: 20%; z-index: 2; display: grid; place-items: center; width: 155px; height: 65px; border-top: 2px solid rgba(255, 255, 255, 0.6); border-radius: var(--radius-full); color: #ffffff; font-size: 23px; transform: rotate(-12deg); }
    .banner-stamp { position: absolute; right: 11%; bottom: 12%; z-index: 2; padding: 10px 13px; border: 1px solid rgba(255, 255, 255, 0.65); border-radius: var(--radius-full); color: #ffffff; text-align: center; font-size: 9px; font-weight: 800; letter-spacing: 1px; line-height: 1.4; transform: rotate(10deg); }
    .demo-notice { display: flex; gap: 10px; align-items: center; background: var(--color-surface-notice); border: 1px solid var(--color-border-notice); border-radius: var(--radius-sm); padding: 12px 15px; margin-bottom: 24px; font-size: var(--text-sm); color: var(--color-text-secondary); }
    .demo-notice strong { color: var(--color-accent-text); white-space: nowrap; }
    .public-section-heading { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); margin-bottom: 15px; }
    .public-section-heading h2 { margin: 0; color: var(--color-text-strong); font-size: var(--text-xl); letter-spacing: -0.7px; }
    .travel-benefits { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin: 24px 0 8px; }
    .travel-benefits article { display: flex; align-items: center; gap: 12px; padding: 15px; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-surface); }
    .travel-benefits article > span { display: grid; place-items: center; width: 33px; height: 33px; flex: none; border-radius: 10px; background: var(--color-surface-lime-soft); color: var(--color-accent-text); font-size: var(--text-2xs); font-weight: 800; }
    .travel-benefits article div { display: grid; gap: 3px; }
    .travel-benefits strong { color: var(--color-text-strong); font-size: var(--text-xs); }
    .travel-benefits small { color: var(--color-text-muted); font-size: var(--text-xs); }
    @media (max-width: 900px) {
      .flight-search { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .route-swap { display: none; }
      .flight-search .search-button { min-height: var(--control-height); }
    }
    @media (max-width: 740px) {
      .travel-banner { grid-template-columns: 1fr; }
      .banner-copy { margin: 14px; padding: 22px; }
      .banner-art { min-height: 190px; }
      .travel-benefits { grid-template-columns: 1fr; }
    }
    @media (max-width: 540px) {
      .flight-search { grid-template-columns: 1fr 1fr; gap: 7px; }
    .flight-search .search-button { grid-column: auto; }
      .demo-notice { flex-direction: column; align-items: flex-start; }
      .public-section-heading { flex-direction: column; align-items: flex-start; }
    }
  `]
})
export class PortadaComponent {
  @Input({ required: true }) busquedaPublica!: BusquedaPublica;
  @Input() destinos: DestinoViaje[] = [];
  @Input() mostrarResultados = false;
  @Output() buscar = new EventEmitter<void>();
  @Output() reservarDestino = new EventEmitter<DestinoViaje>();
}
