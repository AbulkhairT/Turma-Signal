"use client";

type Props = {
  top: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  canZoomIn?: boolean;
  canZoomOut?: boolean;
};

export function ZoomControls({ top, onZoomIn, onZoomOut, onReset, canZoomIn = true, canZoomOut = true }: Props) {
  return (
    <div
      className="floating absolute right-3 z-10 hidden flex-col overflow-hidden !rounded-xl sm:flex"
      style={{ top }}
    >
      <MapButton label="Zoom in" onClick={onZoomIn} disabled={!canZoomIn}>
        <path d="M8 3v10M3 8h10" />
      </MapButton>
      <MapButton label="Zoom out" onClick={onZoomOut} disabled={!canZoomOut}>
        <path d="M3 8h10" />
      </MapButton>
      <MapButton label="Show the whole country" onClick={onReset}>
        <path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" />
      </MapButton>
    </div>
  );
}

function MapButton({
  label,
  onClick,
  disabled,
  children
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="grid h-10 w-10 place-items-center border-b border-line text-ink last:border-b-0 hover:bg-paper disabled:text-ink-muted/40"
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}
