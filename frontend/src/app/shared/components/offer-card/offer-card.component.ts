import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { OfertaViaje } from '../../../models/safetrip.models';
import { FechaEcPipe } from '../../../pipes/fecha-ec.pipe';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'app-offer-card',
  standalone: true,
  imports: [CommonModule, FechaEcPipe, ButtonComponent],
  template: `
    <article class="offer-card">
      <div class="offer-visual" [class.hotel]="oferta.tipoServicio === 'HOTEL'">
        <span aria-hidden="true">{{ oferta.tipoServicio === 'VUELO' ? '✈' : '⌂' }}</span>
        <small>{{ oferta.tipoServicio === 'VUELO' ? 'VUELO' : 'HOTEL' }}</small>
      </div>
      <div class="offer-copy">
        <p class="eyebrow">{{ oferta.destino }}</p>
        <h3>{{ oferta.proveedor }}</h3>
        <p>{{ oferta.descripcion }}</p>
        <div class="offer-dates">
          {{ oferta.salida | fechaEc:'fecha' }} – {{ oferta.regreso | fechaEc:'fecha' }}
        </div>
        <div class="offer-bottom">
          <strong>
            \${{ oferta.precio }}
            <small>USD demo</small>
          </strong>
          <app-button variant="primary" size="sm" (pressed)="seleccionar.emit(oferta)">
            {{ actionLabel }}
          </app-button>
        </div>
      </div>
    </article>
  `
})
export class OfferCardComponent {
  @Input({ required: true }) oferta!: OfertaViaje;
  @Input() actionLabel = 'Elegir';
  @Output() seleccionar = new EventEmitter<OfertaViaje>();
}
