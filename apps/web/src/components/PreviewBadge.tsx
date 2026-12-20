interface PreviewBadgeProps {
  label?: string;
}

export function PreviewBadge({ label = 'V0.1 Preview' }: PreviewBadgeProps) {
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide uppercase"
      style={{
        backgroundColor: 'var(--pc-accent-soft)',
        color: 'var(--pc-text)',
        border: '1px solid var(--pc-accent)',
      }}
    >
      {label}
    </span>
  );
}
