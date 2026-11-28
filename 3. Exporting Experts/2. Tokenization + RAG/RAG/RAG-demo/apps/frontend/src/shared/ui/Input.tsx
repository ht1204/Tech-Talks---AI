import type { InputHTMLAttributes } from 'react';
import { fieldBase } from './field.styles';

export function Input({ style, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input style={{ ...fieldBase, ...style }} {...rest} />;
}
