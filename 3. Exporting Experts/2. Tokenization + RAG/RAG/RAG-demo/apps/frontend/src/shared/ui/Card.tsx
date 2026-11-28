import type { CSSProperties, ReactNode } from 'react';
import * as styles from './Card.styles';

interface CardProps {
  title?: ReactNode;
  style?: CSSProperties;
  children: ReactNode;
}

export function Card({ title, style, children }: CardProps) {
  return (
    <div style={{ ...styles.card, ...style }}>
      {title !== undefined && <h2 style={styles.cardTitle}>{title}</h2>}
      {children}
    </div>
  );
}
