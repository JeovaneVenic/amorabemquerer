const fmt = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export function dataExtensa(d: Date): string {
  return fmt.format(d);
}

export function dataIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}
