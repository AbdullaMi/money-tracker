import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'currency2', standalone: true, pure: true })
export class CurrencyFormatPipe implements PipeTransform {
  transform(value: number | string | null | undefined, decimals = 2): string {
    if (value === null || value === undefined) return '₹0.00';
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return '₹0.00';
    const abs = Math.abs(num);
    const formatted = abs.toLocaleString('en-IN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    return `₹${formatted}`;
  }
}
