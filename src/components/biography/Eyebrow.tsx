import React from 'react';

interface EyebrowProps {
  index: string;
  label: string;
  rightLabel?: string;
}

export const Eyebrow: React.FC<EyebrowProps> = ({ index, label, rightLabel }) => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 'calc(1 * var(--u))',
        paddingBottom: 'calc(1.1 * var(--u))',
        marginBottom: 'calc(2.5 * var(--u))',
        borderBottom: '1px solid var(--border)',
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 'calc(0.65 * var(--u))',
          fontSize: 'var(--t-xs)',
          fontWeight: 500,
          letterSpacing: '0.18em',
          textTransform: 'uppercase',
          color: 'var(--foreground)',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: 'calc(0.42 * var(--u))',
            height: 'calc(0.42 * var(--u))',
            backgroundColor: 'var(--accent)',
            display: 'inline-block',
            flexShrink: 0,
          }}
        />
        <span style={{ color: 'var(--accent)' }}>{index}</span>
        <span style={{ color: 'var(--muted)' }}>/</span>
        <span>{label}</span>
      </div>
      {rightLabel && (
        <span
          style={{
            fontSize: 'var(--t-xs)',
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: 'var(--muted)',
          }}
        >
          {rightLabel}
        </span>
      )}
    </div>
  );
};
