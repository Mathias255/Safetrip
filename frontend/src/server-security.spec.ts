import { describe, expect, it } from 'vitest';
import { aplicarCabecerasSeguras, esArchivoConHash } from './server-security';

describe('cabeceras SSR', () => {
  it('aplica encabezados de seguridad y limita HSTS a producción', () => {
    const headers = new Map<string, string>();
    const response = { setHeader: (name: string, value: string) => headers.set(name, value) };
    aplicarCabecerasSeguras(response, false);
    expect(headers.get('Content-Security-Policy')).toContain("default-src 'self'");
    expect(headers.get('Content-Security-Policy')).toContain("style-src 'self' 'unsafe-inline'");
    expect(headers.get('Content-Security-Policy')).not.toContain("script-src 'unsafe-inline'");
    expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(headers.get('X-Frame-Options')).toBe('DENY');
    expect(headers.has('Strict-Transport-Security')).toBe(false);
    aplicarCabecerasSeguras(response, true);
    expect(headers.get('Strict-Transport-Security')).toContain('max-age=31536000');
  });

  it('asigna caché larga solo a nombres de archivo con hash', () => {
    expect(esArchivoConHash('/browser/main-QJEFNXQ4.js')).toBe(true);
    expect(esArchivoConHash('/browser/index.html')).toBe(false);
  });
});
