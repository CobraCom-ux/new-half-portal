export function formatCurrency(value: number, currency?: string): string {
  let activeCurrency = currency;
  if (!activeCurrency) {
    try {
      const cached = localStorage.getItem('falco_org_settings');
      if (cached) {
        const parsed = JSON.parse(cached);
        activeCurrency = parsed.currency;
      }
    } catch (e) {
      // ignore
    }
  }
  if (!activeCurrency) {
    activeCurrency = 'USD';
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: activeCurrency,
  }).format(value);
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function getMonthYear(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function generateEmployeeIdCode(currentIndex: number): string {
  const num = String(currentIndex + 1).padStart(3, '0');
  return `FC-${num}`;
}

export function calculateNetSalary(base: number, allowance: number, deduction: number): number {
  return Math.max(0, base + allowance - deduction);
}

export function getInitials(name: string): string {
  if (!name) return 'FC';
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function getStatusColor(status: string): string {
  switch (status.toLowerCase()) {
    case 'active':
    case 'present':
    case 'paid':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'inactive':
    case 'absent':
    case 'pending':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'late':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'half-day':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    default:
      return 'bg-slate-50 text-slate-700 border-slate-200';
  }
}
