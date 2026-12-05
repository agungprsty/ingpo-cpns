import { crowdCounts } from "@/lib/pelamar";

export function PersonIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 22"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="8" cy="4.2" r="3" />
      <path d="M3.2 12.2C3.2 9.7 5.2 8.2 8 8.2s4.8 1.5 4.8 4v3.1a1.1 1.1 0 0 1-1.1 1.1h-.9v4.1a1.1 1.1 0 0 1-1.1 1.1H6.3a1.1 1.1 0 0 1-1.1-1.1v-4.1h-.9a1.1 1.1 0 0 1-1.1-1.1v-3.1Z" />
    </svg>
  );
}

type CrowdIconsProps = {
  ratio: number;
  maxIcons: number;
  tone: "hot" | "mid" | "cool";
  size?: "sm" | "md" | "lg";
};

export function CrowdIcons({ ratio, maxIcons, tone, size = "sm" }: CrowdIconsProps) {
  const { rivalsShown, hasPartial, overflow } = crowdCounts(ratio, maxIcons);
  const rivalTone = tone === "hot" ? "is-hot" : tone === "mid" ? "is-mid" : "is-cool";

  return (
    <span className={`crowd-icons crowd-${size}`} aria-hidden="true">
      <PersonIcon className="p-icon p-seat" />
      {hasPartial && <PersonIcon className={`p-icon p-rival p-partial ${rivalTone}`} />}
      {Array.from({ length: rivalsShown }, (_, idx) => (
        <PersonIcon key={idx} className={`p-icon p-rival ${rivalTone}`} />
      ))}
      {overflow > 0 && <span className={`crowd-more num ${rivalTone}`}>+{overflow}</span>}
    </span>
  );
}
