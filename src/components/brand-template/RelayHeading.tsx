import React from 'react';

interface RelayHeadingProps {
  as?: 'h1' | 'h2' | 'h3';
  text: string;
  /** Optional explicit phrase to style in expressive italic serif; defaults to the last word */
  italicPhrase?: string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Renders Relay's signature editorial heading contrast:
 * crisp geometric sans display paired with an expressive italic serif accent word.
 */
export const RelayHeading: React.FC<RelayHeadingProps> = ({
  as: Tag = 'h2',
  text,
  italicPhrase,
  className = '',
  style,
}) => {
  const trimmed = text.trim();
  if (!trimmed) return null;

  let before = trimmed;
  let emphasis = '';
  let after = '';

  if (italicPhrase && trimmed.toLowerCase().includes(italicPhrase.toLowerCase())) {
    const idx = trimmed.toLowerCase().indexOf(italicPhrase.toLowerCase());
    before = trimmed.slice(0, idx);
    emphasis = trimmed.slice(idx, idx + italicPhrase.length);
    after = trimmed.slice(idx + italicPhrase.length);
  } else {
    const words = trimmed.split(/\s+/);
    if (words.length >= 2) {
      emphasis = words.pop() || '';
      before = `${words.join(' ')} `;
    }
  }

  return (
    <Tag
      className={className}
      style={{
        fontFamily: 'var(--relay-display-font)',
        textWrap: 'balance',
        ...style,
      }}
    >
      {before}
      {emphasis && (
        <span
          className="italic font-normal"
          style={{
            fontFamily: 'var(--relay-display-font)',
            letterSpacing: '0.005em',
            fontSize: '1.08em',
          }}
        >
          {emphasis}
        </span>
      )}
      {after}
    </Tag>
  );
};
