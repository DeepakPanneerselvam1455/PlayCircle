interface BrandMarkProps {
  size?: number;
}

export function BrandMark({ size = 36 }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="128" height="128" rx="28" fill="#0B1020" />
      <circle cx="64" cy="64" r="42" fill="none" stroke="#8B5CF6" strokeWidth="10" />
      <circle
        cx="64"
        cy="64"
        r="22"
        fill="none"
        stroke="#F8FAFC"
        strokeWidth="6"
        strokeDasharray="10 8"
      />
      <polygon points="57,50 81,64 57,78" fill="#F8FAFC" />
    </svg>
  );
}
