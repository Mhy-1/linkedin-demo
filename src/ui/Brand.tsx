export function Brand() {
  return (
    <svg className="brandMark" viewBox="0 0 28 28" aria-hidden="true">
      <path d="M3 4h22v11H3z" fill="#fff" />
      <path d="M3 15h22l-3.6 8.5H6.6z" fill="#9fb0ff" />
    </svg>
  );
}

export function ScreenShape({ kind }: { kind: 'phone' | 'desktop' }) {
  return (
    <svg className="screenShape" viewBox="0 0 20 20" aria-hidden="true">
      {kind === 'phone' ? (
        <path d="M6.2 2.2h7.6c.7 0 1.2.5 1.2 1.2v13.2c0 .7-.5 1.2-1.2 1.2H6.2c-.7 0-1.2-.5-1.2-1.2V3.4c0-.7.5-1.2 1.2-1.2ZM8.8 15.4h2.4" />
      ) : (
        <path d="M2.6 3.6h14.8c.6 0 1 .4 1 1v8.2c0 .6-.4 1-1 1H2.6c-.6 0-1-.4-1-1V4.6c0-.6.4-1 1-1ZM7 17h6M10 13.8V17" />
      )}
    </svg>
  );
}
