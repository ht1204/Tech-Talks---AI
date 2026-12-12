/**
 * useLlmConfig Hook
 * Global LLM configuration shared by every section: provider, model,
 * custom model ID and Mock/Live execution mode, synced with the server catalog.
 */

import { useEffect, useRef, useState } from 'react';
import { fetchProviders } from '../services/llmService.js';
import { FALLBACK_PROVIDERS, CUSTOM_MODEL_ID } from '../constants/llmConstants.js';

export const useLlmConfig = () => {
  const [provider, setProvider] = useState('anthropic');
  const [model, setModel] = useState('claude-sonnet-5-5');
  const [customModel, setCustomModel] = useState('');
  const [mode, setMode] = useState('mock');
  const [providers, setProviders] = useState(FALLBACK_PROVIDERS);

  const selectionRef = useRef({ provider, model });

  useEffect(() => {
    selectionRef.current = { provider, model };
  });

  useEffect(() => {
    let cancelled = false;
    fetchProviders().then((list) => {
      if (cancelled || !list?.length) return;
      setProviders(list);

      const { provider: currentProvider, model: currentModel } = selectionRef.current;
      const info = list.find((p) => p.id === currentProvider);
      if (!info) {
        setProvider(list[0].id);
        setModel(list[0].defaultModel);
      } else if (info.defaultModel && !(info.models || []).some((m) => m.id === currentModel) && currentModel !== CUSTOM_MODEL_ID) {
        setModel(info.defaultModel);
      }
    });
    return () => { cancelled = true; };
  }, []);

  const providerInfo = providers.find((p) => p.id === provider) || providers[0] || FALLBACK_PROVIDERS[0];

  const selectProvider = (id) => {
    setProvider(id);
    const info = providers.find((p) => p.id === id);
    if (info) setModel(info.defaultModel);
  };

  const effectiveModel = model === CUSTOM_MODEL_ID
    ? (customModel.trim() || providerInfo?.defaultModel || '')
    : model;

  return {
    provider,
    model,
    customModel,
    setCustomModel,
    selectProvider,
    setModel,
    mode,
    setMode,
    providers,
    providerInfo,
    effectiveModel,
    llm: { provider, model: effectiveModel },
    keyConfigured: !!providerInfo?.keyConfigured
  };
};
