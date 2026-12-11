import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FiltroTipoServicio, OfertaViaje, OrdenOfertas } from '../../models/safetrip.models';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { CardComponent } from '../../shared/components/card/card.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { OfferCardComponent } from '../../shared/components/offer-card/offer-card.component';

@Component({
  selector: 'app-buscar-viajes-tab',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    BadgeComponent,
    CardComponent,
    EmptyStateComponent,
    FormFieldComponent,
    OfferCardComponent
  ],
  template: `
    <section id="panel-buscar" role="tabpanel" aria-labelledby="tab-buscar" tabindex="0">
      <app-card variant="panel">
        <div class="section-heading">
          <div>
            <p class="eyebrow">CATÁLOGO DE PRUEBA</p>
            <h2>Encuentra tu próximo viaje</h2>
          </div>
          <app-badge variant="safe">Ofertas ficticias</app-badge>
        </div>

        <form class="search-filters" (submit)="$event.preventDefault()">
          <app-form-field label="Destino" forId="buscar-destino">
            <input
              id="buscar-destino"
              class="st-input"
              type="search"
              [ngModel]="filtroDestino"
              (ngModelChange)="filtroDestinoChange.emit($event)"
              name="filtroDestino"
              placeholder="Cusco, Lima..."
            />
          </app-form-field>

          <app-form-field label="Tipo" forId="buscar-tipo">
            <select
              id="buscar-tipo"
              class="st-select"
              [ngModel]="filtroTipoServicio"
              (ngModelChange)="filtroTipoServicioChange.emit($event)"
              name="filtroTipoServicio"
            >
              <option value="TODOS">Todos</option>
              <option value="VUELO">Vuelos</option>
              <option value="HOTEL">Hoteles</option>
            </select>
          </app-form-field>

          <app-form-field label="Salida desde" forId="buscar-salida">
            <input
              id="buscar-salida"
              class="st-input"
              type="date"
              [ngModel]="filtroFechaViaje"
              (ngModelChange)="filtroFechaViajeChange.emit($event)"
              name="filtroFechaViaje"
            />
          </app-form-field>

          <app-form-field label="Precio máx. USD" forId="buscar-precio">
            <input
              id="buscar-precio"
              class="st-input"
              type="number"
              min="0"
              [ngModel]="filtroPrecioMaximo"
              (ngModelChange)="filtroPrecioMaximoChange.emit($event)"
              name="filtroPrecioMaximo"
            />
          </app-form-field>

          <app-form-field label="Ordenar por" forId="buscar-orden">
            <select
              id="buscar-orden"
              class="st-select"
              [ngModel]="ordenOfertas"
              (ngModelChange)="ordenOfertasChange.emit($event)"
              name="ordenOfertas"
            >
              <option value="fecha">Fecha más próxima</option>
              <option value="precio">Menor precio</option>
            </select>
          </app-form-field>
        </form>

        <div class="offer-grid" *ngIf="cargandoOfertas" aria-label="Cargando catálogo de viajes">
          <article *ngFor="let item of [1, 2, 3]" class="skeleton-card" aria-hidden="true">
            <div class="skeleton skeleton-image"></div>
            <div class="skeleton-copy">
              <div class="skeleton skeleton-line short"></div>
              <div class="skeleton skeleton-line"></div>
              <div class="skeleton skeleton-line medium"></div>
            </div>
          </article>
        </div>

        <div class="offer-grid" *ngIf="!cargandoOfertas">
          <app-offer-card
            *ngFor="let oferta of ofertas"
            [oferta]="oferta"
            actionLabel="Elegir"
            (seleccionar)="seleccionarOferta.emit($event)"
          ></app-offer-card>

          <app-empty-state
            *ngIf="ofertas.length === 0"
            icon="search"
            message="No encontramos ofertas con esos filtros."
            [suggestion]="ofertasQueExcedenPrecio ? 'Prueba subiendo el precio máximo.' : 'Prueba cambiando el destino, tipo o fecha de salida.'"
          ></app-empty-state>
        </div>
      </app-card>
    </section>
  `,
  styles: [`
    .search-filters {
      display: grid;
      grid-template-columns: 1.35fr 0.9fr 1fr 0.95fr 1.05fr;
      gap: 11px;
      margin: 0 0 var(--space-5);
      align-items: end;
    }
    @media (max-width: 960px) {
      .search-filters {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 520px) {
      .search-filters {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class BuscarViajesTabComponent {
  @Input() ofertas: OfertaViaje[] = [];
  @Input() cargandoOfertas = false;
  @Input() ofertasQueExcedenPrecio = false;
  @Input() filtroDestino = '';
  @Input() filtroTipoServicio: FiltroTipoServicio = 'TODOS';
  @Input() filtroFechaViaje = '';
  @Input() filtroPrecioMaximo = 2000;
  @Input() ordenOfertas: OrdenOfertas = 'fecha';

  @Output() filtroDestinoChange = new EventEmitter<string>();
  @Output() filtroTipoServicioChange = new EventEmitter<FiltroTipoServicio>();
  @Output() filtroFechaViajeChange = new EventEmitter<string>();
  @Output() filtroPrecioMaximoChange = new EventEmitter<number>();
  @Output() ordenOfertasChange = new EventEmitter<OrdenOfertas>();
  @Output() seleccionarOferta = new EventEmitter<OfertaViaje>();
}
