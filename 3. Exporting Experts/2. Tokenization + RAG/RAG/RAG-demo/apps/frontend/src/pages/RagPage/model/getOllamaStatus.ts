import type { HealthResponse } from '@rag-demo/shared-types';
import type { StatusBadgeVariant } from '@/shared/ui/StatusBadge.styles';

export interface OllamaStatusView {
  variant: StatusBadgeVariant;
  label: string;
}

export function getOllamaStatus(health: HealthResponse | null): OllamaStatusView {
  if (!health) {
    return { variant: 'warning', label: 'Checking Ollama...' };
  }

  const { ollama } = health;

  if (!ollama?.healthy) {
    return { variant: 'error', label: `Ollama offline: ${ollama?.error}` };
  }

  const missingModels = ollama.missingModels ?? [];

  if (missingModels.length > 0) {
    return {
      variant: 'warning',
      label: `Ollama connected — missing models: ${missingModels.join(', ')}`,
    };
  }

  return { variant: 'ok', label: `Ollama connected (${ollama.models?.length ?? 0} models)` };
}
