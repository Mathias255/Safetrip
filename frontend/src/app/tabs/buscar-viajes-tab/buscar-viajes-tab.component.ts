import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DestinoViaje } from '../../models/safetrip.models';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { CardComponent } from '../../shared/components/card/card.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';

@Component({
  selector: 'app-buscar-viajes-tab',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonComponent, CardComponent, EmptyStateComponent, FormFieldComponent],
  template: `
    <section id="panel-buscar" role="tabpanel" aria-labelledby="tab-buscar" tabindex="0">
      <app-card variant="panel">
        <div class="section-heading">
          <div>
            <p class="eyebrow">DESTINOS DE ECUADOR</p>
            <h2>Encuentra tu próximo lugar</h2>
          </div>
          <span class="destination-count">{{ destinos.length }} lugares</span>
        </div>

        <form class="destination-filters" (submit)="$event.preventDefault()">
          <app-form-field label="Buscar lugar" forId="buscar-destino">
            <input id="buscar-destino" class="st-input" type="search" [ngModel]="filtroDestino"
              (ngModelChange)="filtroDestinoChange.emit($event)" name="filtroDestino" placeholder="Baños, Quito..." />
          </app-form-field>
          <app-form-field label="Precio máximo (USD)" forId="buscar-precio">
            <input id="buscar-precio" class="st-input" type="number" min="0" [ngModel]="filtroPrecioMaximo"
              (ngModelChange)="cambiarPrecio($event)" name="filtroPrecioMaximo" />
          </app-form-field>
        </form>

        <p class="simulation-note">Simulación, sin compra real. Los precios, rutas, horarios y disponibilidad no están confirmados.</p>
        <div class="destination-results" *ngIf="destinos.length; else sinDestinos">
          <article class="destination-result" *ngFor="let destino of destinos">
            <img *ngIf="destino.imagenData" [src]="destino.imagenData" [alt]="'Foto de ' + destino.nombre" />
            <div class="destination-result-copy">
              <p class="eyebrow">{{ destino.pais }}</p>
              <h3>{{ destino.nombre }}</h3>
              <p>{{ destino.descripcion }}</p>
              <div class="destination-result-booking" *ngIf="destino.precio && destino.precio > 0; else precioPendiente">
                <strong>\${{ destino.precio }} <small>USD simulado · sin compra real</small></strong>
                <app-button variant="primary" size="sm" (pressed)="reservarDestino.emit(destino)">Reservar</app-button>
              </div>
              <ng-template #precioPendiente><small class="pending-price">Precio por definir</small></ng-template>
            </div>
          </article>
        </div>
        <ng-template #sinDestinos>
          <app-empty-state icon="search" message="No hay lugares que coincidan con tu búsqueda."
            suggestion="Prueba otro nombre o consulta más tarde; el administrador publica nuevos destinos." />
        </ng-template>
      </app-card>
    </section>
  `,
  styles: [`
    .destination-filters { display: grid; grid-template-columns: minmax(220px, 1.4fr) minmax(160px, .7fr); gap: 12px; margin-bottom: 20px; }
    .destination-count { color: var(--color-text-muted); font-size: var(--text-sm); }
    .simulation-note { margin: -8px 0 16px; color: var(--color-text-muted); font-size: var(--text-sm); }
    .destination-results { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px; }
    .destination-result { overflow: hidden; border: 1px solid var(--color-border); border-radius: var(--radius-lg); background: var(--color-surface); }
    .destination-result > img { display: block; width: 100%; height: 190px; object-fit: cover; background: var(--color-surface-subtle); }
    .destination-result-copy { padding: 16px; }
    .destination-result-copy .eyebrow { margin-bottom: 4px; }
    .destination-result-copy h3 { margin: 0 0 8px; color: var(--color-text-strong); font-size: var(--text-lg); }
    .destination-result-copy > p:not(.eyebrow) { min-height: 48px; margin: 0; color: var(--color-text-muted); }
    .destination-result-booking { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 14px; }
    .destination-result-booking strong { display: grid; color: var(--color-text-strong); font-size: var(--text-lg); }
    .destination-result-booking small, .pending-price { color: var(--color-text-muted); font-size: var(--text-xs); font-weight: 500; }
    .pending-price { display: block; margin-top: 14px; }
    @media (max-width: 560px) { .destination-filters { grid-template-columns: 1fr; } }
  `]
})
export class BuscarViajesTabComponent {
  @Input() destinos: DestinoViaje[] = [];
  @Input() filtroDestino = '';
  @Input() filtroPrecioMaximo = 2000;

  @Output() filtroDestinoChange = new EventEmitter<string>();
  @Output() filtroPrecioMaximoChange = new EventEmitter<number>();
  @Output() reservarDestino = new EventEmitter<DestinoViaje>();

  cambiarPrecio(valor: string | number): void {
    this.filtroPrecioMaximoChange.emit(Number(valor) || 0);
  }
}
