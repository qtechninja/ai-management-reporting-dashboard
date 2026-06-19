const variants = {
  primary: 'badge-primary',
  success: 'badge-success',
  warning: 'badge-warning',
  danger: 'badge-danger',
  gray: 'badge bg-gray-100 text-gray-600',
};

export default function Badge({ children, variant = 'gray' }) {
  return <span className={variants[variant] || variants.gray}>{children}</span>;
}

export function PlanBadge({ plan }) {
  const map = { starter: 'gray', pro: 'primary', enterprise: 'success' };
  return <Badge variant={map[plan] || 'gray'}>{plan}</Badge>;
}

export function StatusBadge({ status }) {
  const map = { active: 'success', churned: 'danger' };
  return <Badge variant={map[status] || 'gray'}>{status}</Badge>;
}
