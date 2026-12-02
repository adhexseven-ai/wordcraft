import React from 'react';

interface WordIconProps {
  name: string;
  size?: number;
  className?: string;
}

export const WordIcon: React.FC<WordIconProps> = ({ name, size = 16, className = '' }) => {
  return (
    <img
      src={`/icons/${name}.svg`}
      alt=""
      width={size}
      height={size}
      className={`wc-icon ${className}`}
      draggable={false}
    />
  );
};
