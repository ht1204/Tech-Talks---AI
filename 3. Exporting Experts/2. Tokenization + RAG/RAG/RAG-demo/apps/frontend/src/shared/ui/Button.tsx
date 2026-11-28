import type { ButtonHTMLAttributes } from 'react';
import { buttonBase, buttonVariants, type ButtonVariant } from './Button.styles';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export function Button({ variant = 'primary', style, children, ...rest }: ButtonProps) {
  return (
    <button type="button" style={{ ...buttonBase, ...buttonVariants[variant], ...style }} {...rest}>
      {children}
    </button>
  );
}
