import { getLocale } from '../../i18n';

/** Los precios de Cardmarket van siempre en euros. */
export function formatMoney(value: number): string {
  return value.toLocaleString(getLocale(), { style: 'currency', currency: 'EUR' });
}
