import { Pipe, PipeTransform } from '@angular/core';
import { formatearFechaEc } from '../utils/formatters';

@Pipe({
  name: 'fechaEc',
  standalone: true
})
export class FechaEcPipe implements PipeTransform {
  transform(
    value: string | Date | null | undefined,
    formato: 'fecha' | 'fechaHora' | 'diaMes' = 'fechaHora'
  ): string {
    return formatearFechaEc(value, formato);
  }
}
