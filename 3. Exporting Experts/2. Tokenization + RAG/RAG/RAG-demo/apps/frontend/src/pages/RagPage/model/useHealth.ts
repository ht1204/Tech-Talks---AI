import { useEffect, useState } from 'react';
import type { HealthResponse } from '@rag-demo/shared-types';
import { ragApi } from '@/shared/api/ragApi';

export function useHealth(): HealthResponse | null {
  const [health, setHealth] = useState<HealthResponse | null>(null);

  useEffect(() => {
    ragApi.health().then(setHealth).catch(console.error);
  }, []);

  return health;
}
