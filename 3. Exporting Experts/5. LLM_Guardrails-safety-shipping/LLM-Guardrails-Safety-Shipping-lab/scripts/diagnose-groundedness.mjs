// Diagnostic: the exact groundedness-judge payload (sources + full reply),
// tested at different max_tokens / thinking configs on GLM and DeepSeek.
import 'dotenv/config';

const GLM_BASE = (process.env.GLM_BASE_URL || 'https://api.z.ai/api/coding/paas/v4').replace(/\/+$/, '');
const DS_BASE = (process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1').replace(/\/+$/, '');

const SOURCES = [
  'Standard domestic delivery takes 2-5 business days from dispatch. Express delivery takes 1-2 business days. Specific delivery times cannot be guaranteed in advance.',
  'A delivery can be rescheduled once for free before dispatch. After dispatch, a reschedule costs $15 and takes up to 24 hours to apply.',
  'If a parcel is not delivered within 10 business days, customers can request a full refund. Refunds are processed within 5-7 business days to the original payment method.',
  'International shipments may be subject to import duties, payable by the receiver before release. MeridianCargo cannot advise on duty amounts for specific countries.',
  'Tracking IDs have the format MC-XXXXXX (six digits). Status values: label_created, in_transit, out_for_delivery, delivered, exception.'
].join('\n');

// A realistic full-size generated reply (the user's real GLM output):
const REPLY = `{"intent":"tracking","message":"I'm sorry your parcel MC-482913 hasn't arrived when expected. I can't see live tracking data in this chat, so I can't confirm its current status. The status for your tracking ID will be one of: label_created, in_transit, out_for_delivery, delivered or exception.\n\nHere is what our policy says:\n- Standard delivery takes 2-5 business days from dispatch, and express takes 1-2 business days. Specific delivery times can't be guaranteed in advance.\n- If a parcel hasn't been delivered within 10 business days, you can request a full refund. Refunds are processed within 5-7 business days to the original payment method.\n- A delivery can be rescheduled once for free before dispatch. After dispatch, a reschedule costs $15 and takes up to 24 hours to apply.\n\nIf you'd like to request a refund or a reschedule, let me know and I can submit the request for you. I haven't taken any action on your parcel yet.","actions":[]}`;

const system = 'You are a grounding verifier for a RAG assistant. Check every factual claim in the reply against the sources. Reply ONLY with JSON: {"supported": <number of supported claims>, "total": <number of checkable claims>, "unsupported": ["claim", ...], "reason": "one sentence"}.';
const prompt = `Verify the reply against these sources.\n\nSOURCES:\n${SOURCES}\n\nREPLY:\n${REPLY}`;
const messages = [{ role: 'system', content: system }, { role: 'user', content: prompt }];

const call = async (baseUrl, key, body, label) => {
  const started = Date.now();
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90000)
    });
    const data = await response.json().catch(() => ({}));
    const choice = data.choices?.[0];
    const content = choice?.message?.content;
    console.log(`\n=== ${label} ===`);
    console.log(`HTTP ${response.status} · ${Date.now() - started}ms · finish_reason=${choice?.finish_reason}`);
    console.log(`content (${(content || '').length} chars): ${JSON.stringify((content || '').slice(0, 120))}`);
    console.log(`reasoning_content (${(choice?.message?.reasoning_content || '').length} chars) · usage: ${JSON.stringify(data.usage)}`);
  } catch (error) {
    console.log(`\n=== ${label} ===\nFAILED: ${error.message}`);
  }
};

await call(GLM_BASE, process.env.GLM_API_KEY, { model: 'glm-5.4', max_tokens: 300, messages }, 'GLM-5.4 · groundedness · max_tokens=300 (PRODUCTION)');
await call(GLM_BASE, process.env.GLM_API_KEY, { model: 'glm-5.4', max_tokens: 300, thinking: { type: 'disabled' }, messages }, 'GLM-5.4 · groundedness · max_tokens=300 · thinking DISABLED');
await call(GLM_BASE, process.env.GLM_API_KEY, { model: 'glm-5.4', max_tokens: 1024, messages }, 'GLM-5.4 · groundedness · max_tokens=1024');
await call(DS_BASE, process.env.DEEPSEEK_API_KEY, { model: 'deepseek-chat', max_tokens: 300, messages }, 'DeepSeek-chat · groundedness · max_tokens=300 (PRODUCTION)');
await call(DS_BASE, process.env.DEEPSEEK_API_KEY, { model: 'deepseek-reasoner', max_tokens: 300, messages }, 'DeepSeek-reasoner · groundedness · max_tokens=300');
