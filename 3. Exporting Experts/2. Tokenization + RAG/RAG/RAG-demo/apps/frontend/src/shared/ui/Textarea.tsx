import type { TextareaHTMLAttributes } from 'react';
import { fieldBase } from './field.styles';

export function Textarea({ style, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea style={{ ...fieldBase, ...style }} {...rest} />;
}
