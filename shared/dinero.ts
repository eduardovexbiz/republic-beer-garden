const usd = new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtUsd = (n: number) => '$' + usd.format(n);
export const fmtBs = (n: number) => 'Bs ' + usd.format(n);
export const SERVICIO = 0.10; // LEGAL: confirmar con el local
export const redondear = (n: number) => Math.round(n * 100) / 100;
