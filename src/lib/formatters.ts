export function formatINR(value: number, decimals = 0): string {
  return (
    '₹' +
    Number(value || 0).toLocaleString('en-IN', {
      maximumFractionDigits: decimals,
      minimumFractionDigits: decimals,
    })
  );
}

export function formatLakh(value: number): string {
  if (value >= 100000) {
    return '₹' + (value / 100000).toFixed(value >= 1000000 ? 1 : 2) + ' L';
  }
  return formatINR(value);
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}
