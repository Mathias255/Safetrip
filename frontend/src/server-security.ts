export interface HeaderResponse {
  setHeader(name: string, value: string): void;
}

export function aplicarCabecerasSeguras(res: HeaderResponse, produccion: boolean): void {
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  if (produccion) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
}

export function esArchivoConHash(filePath: string): boolean {
  const nombre = filePath.split(/[\\/]/).pop() ?? '';
  return /[.-][a-z0-9_-]{8,}[.-]/i.test(nombre);
}
