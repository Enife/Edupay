export function QrPreview() {
  return (
    <div
      className="p-gutter-xs bg-light-surface rounded-sm border border-light-outline-variant shrink-0"
      aria-label="Receipt QR Code Preview"
    >
      <svg
        width="48"
        height="48"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="2" y="2" width="7" height="7" rx="1" stroke="#0F172A" strokeWidth="1.75" />
        <rect x="4.5" y="4.5" width="2" height="2" fill="#065F46" />
        <rect x="15" y="2" width="7" height="7" rx="1" stroke="#0F172A" strokeWidth="1.75" />
        <rect x="17.5" y="4.5" width="2" height="2" fill="#065F46" />
        <rect x="2" y="15" width="7" height="7" rx="1" stroke="#0F172A" strokeWidth="1.75" />
        <rect x="4.5" y="17.5" width="2" height="2" fill="#065F46" />
        <rect x="11" y="3" width="2" height="2" fill="#0F172A" />
        <rect x="11" y="7" width="2" height="2" fill="#0F172A" />
        <rect x="3" y="11" width="2" height="2" fill="#0F172A" />
        <rect x="7" y="11" width="2" height="2" fill="#0F172A" />
        <rect x="11" y="11" width="3" height="3" fill="#065F46" />
        <rect x="16" y="11" width="2" height="2" fill="#0F172A" />
        <rect x="20" y="11" width="2" height="2" fill="#0F172A" />
        <rect x="11" y="16" width="2" height="2" fill="#0F172A" />
        <rect x="15" y="15" width="2" height="2" fill="#0F172A" />
        <rect x="19" y="15" width="3" height="2" fill="#0F172A" />
        <rect x="11" y="20" width="3" height="2" fill="#0F172A" />
        <rect x="16" y="19" width="2" height="3" fill="#0F172A" />
        <rect x="20" y="19" width="2" height="3" fill="#065F46" />
      </svg>
    </div>
  );
}
