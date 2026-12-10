/*
 * From Uiverse.io by satyamchaudharydev - https://uiverse.io/satyamchaudharydev/hungry-parrot-44
 * MIT License, Copyright (c) satyamchaudharydev (satyam)
 */
import React from 'react';

export interface BackToTopButtonProps {
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
}

export const BackToTopButton: React.FC<BackToTopButtonProps> = ({
  onClick,
  className = '',
  style,
  ariaLabel = 'Back to top',
}) => {
  const handleClick = () => {
    if (onClick) {
      onClick();
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={ariaLabel}
      className={`uiverse-back-to-top${className ? ` ${className}` : ''}`}
      style={style}
    >
      <span className="uiverse-back-to-top-text">
        <span>Back</span>
        <span>to</span>
        <span>top</span>
      </span>
      <span className="uiverse-back-to-top-clone" aria-hidden="true">
        <span>Back</span>
        <span>to</span>
        <span>top</span>
      </span>
      <svg
        strokeWidth="2"
        stroke="currentColor"
        viewBox="0 0 24 24"
        fill="none"
        className="uiverse-back-to-top-arrow h-6 w-6"
        xmlns="http://www.w3.org/2000/svg"
        width="20px"
        aria-hidden="true"
      >
        <path
          d="M14 5l7 7m0 0l-7 7m7-7H3"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
};
