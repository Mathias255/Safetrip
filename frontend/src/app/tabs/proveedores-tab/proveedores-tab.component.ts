import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { CardComponent } from '../../shared/components/card/card.component';

@Component({
  selector: 'app-proveedores-tab',
  standalone: true,
  imports: [CommonModule, BadgeComponent, CardComponent],
  template: `
    <section id="panel-proveedores" class="providers-page" role="tabpanel" aria-labelledby="tab-proveedores" tabindex="0">
      <div class="providers-heading">
        <div>
          <p class="eyebrow">GESTIÓN DE PROVEEDORES</p>
          <h1>Seguridad de servicios externos</h1>
          <p class="muted">Una agencia de viajes trabaja con empresas que participan en la búsqueda, reserva y pago de viajes.</p>
        </div>
        <app-badge variant="safe">4 categorías</app-badge>
      </div>

      <div class="provider-grid">
        <app-card variant="panel">
          <span class="provider-icon" aria-hidden="true">✈</span>
          <p class="eyebrow">TRANSPORTE AÉREO</p>
          <h2>Aerolíneas</h2>
          <p class="muted">Verifica la protección de los sistemas que consultan disponibilidad y gestionan reservas.</p>
        </app-card>
        <app-card variant="panel">
          <span class="provider-icon" aria-hidden="true">⌂</span>
          <p class="eyebrow">ALOJAMIENTO</p>
          <h2>Hoteles</h2>
          <p class="muted">Revisa cómo se protegen los datos de huéspedes, disponibilidad y confirmaciones.</p>
        </app-card>
        <app-card variant="panel">
          <span class="provider-icon" aria-hidden="true">⌖</span>
          <p class="eyebrow">EXPERIENCIAS</p>
          <h2>Operadores turísticos</h2>
          <p class="muted">Evalúa el acceso a itinerarios, información de viajeros y servicios contratados.</p>
        </app-card>
        <app-card variant="panel">
          <span class="provider-icon" aria-hidden="true">▣</span>
          <p class="eyebrow">TRANSACCIONES</p>
          <h2>Plataformas de pago</h2>
          <p class="muted">Comprueba las medidas de protección de transacciones y datos de pago.</p>
        </app-card>
      </div>

      <app-card variant="panel" class="transport-demo-card">
        <div class="section-heading">
          <div>
            <p class="eyebrow">PROVEEDORES DE TRANSPORTE</p>
            <h2>Opciones para reservas de demostración</h2>
          </div>
          <app-badge variant="neutral">Sin disponibilidad confirmada</app-badge>
        </div>
        <p class="muted">Estos nombres sirven para probar reservas. Su inclusión no implica una relación comercial con SafeTrip ni confirma rutas, horarios o asientos.</p>
        <div class="transport-groups">
          <div>
            <h3>Aerolíneas</h3>
            <p>LATAM Ecuador · Avianca Ecuador · Aeroregional</p>
          </div>
          <div>
            <h3>Buses interprovinciales</h3>
            <p>Cooperativa Loja · Flota Imbabura · Flota Pelileo · Reina del Camino · Panamericana · Transportes Ecuador · Cooperativa Baños · Transportes Occidentales · Trans Esmeraldas · Libertad Peninsular</p>
          </div>
        </div>
      </app-card>

      <app-card variant="panel" class="provider-controls">
        <div class="section-heading">
          <div>
            <p class="eyebrow">CONTROLES DE SEGURIDAD</p>
            <h2>Medidas para revisar con cada proveedor</h2>
          </div>
          <app-badge variant="neutral">Antes y durante el servicio</app-badge>
        </div>
        <ul class="control-list">
          <li><span class="control-check" aria-hidden="true">1</span><div><strong>Verificar la seguridad del proveedor</strong><p>Revisar sus prácticas, controles y antecedentes de seguridad antes de integrar el servicio.</p></div></li>
          <li><span class="control-check" aria-hidden="true">2</span><div><strong>Establecer acuerdos de confidencialidad</strong><p>Definir por escrito cómo se protege y utiliza la información compartida.</p></div></li>
          <li><span class="control-check" aria-hidden="true">3</span><div><strong>Controlar el intercambio de información</strong><p>Compartir únicamente los datos necesarios y limitar quién puede consultarlos.</p></div></li>
          <li><span class="control-check" aria-hidden="true">4</span><div><strong>Evaluar los riesgos de servicios externos</strong><p>Identificar riesgos asociados a integraciones, disponibilidad y manejo de datos.</p></div></li>
        </ul>
      </app-card>
    </section>
  `,
  styles: [`
    .providers-page { display: grid; gap: 18px; }
    .providers-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 18px; margin: 8px 0 4px; }
    .providers-heading h1 { margin: 0 0 8px; color: var(--color-text-strong); font-size: var(--text-2xl); }
    .providers-heading .muted { max-width: 720px; margin: 0; }
    .provider-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 13px; }
    .provider-grid h2 { margin: 0 0 8px; color: var(--color-text-strong); font-size: var(--text-lg); }
    .provider-grid .muted { margin: 0; font-size: var(--text-sm); }
    .transport-demo-card h2 { margin: 0; color: var(--color-text-strong); font-size: var(--text-xl); }
    .transport-groups { display: grid; grid-template-columns: 1fr 2fr; gap: 14px; margin-top: 14px; }
    .transport-groups > div { padding: 14px; border: 1px solid var(--color-border-subtle); border-radius: var(--radius-md); background: var(--color-surface-subtle); }
    .transport-groups h3 { margin: 0 0 6px; color: var(--color-text-strong); font-size: var(--text-sm); }
    .transport-groups p { margin: 0; color: var(--color-text-muted); font-size: var(--text-sm); }
    .provider-icon { display: grid; place-items: center; width: 40px; height: 40px; margin-bottom: 14px; border-radius: var(--radius-md); background: var(--color-surface-lime-soft); color: var(--color-accent-text); font-size: 20px; }
    .provider-controls h2 { margin: 0; color: var(--color-text-strong); font-size: var(--text-xl); }
    .control-list { display: grid; gap: 0; margin: 0; padding: 0; list-style: none; }
    .control-list li { display: flex; gap: 13px; padding: 15px 0; border-top: 1px solid var(--color-border-subtle); }
    .control-check { display: grid; place-items: center; width: 28px; height: 28px; flex: none; border-radius: 50%; background: var(--color-surface-tint); color: var(--color-success); font-size: var(--text-xs); font-weight: 800; }
    .control-list strong { color: var(--color-text-strong); font-size: var(--text-sm); }
    .control-list p { margin: 4px 0 0; color: var(--color-text-muted); font-size: var(--text-sm); }
    @media (max-width: 980px) { .provider-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 560px) { .provider-grid { grid-template-columns: 1fr; } .providers-heading { align-items: flex-start; flex-direction: column; } .transport-groups { grid-template-columns: 1fr; } }
  `]
})
export class ProveedoresTabComponent {}
