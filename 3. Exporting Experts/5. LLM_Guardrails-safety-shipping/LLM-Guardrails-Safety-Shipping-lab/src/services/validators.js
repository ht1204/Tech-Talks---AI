// ─────────────────────────────────────────────────────────────────────────
// Deterministic validators — the fast, cheap, predictable layer.
// Each check returns { passed, severity, findings, action, rewritten? }.
// Regex first, schemas, allow/deny lists: exactly what the talk recommends
// to run before spending a single model token.
// ─────────────────────────────────────────────────────────────────────────

// Robust JSON extractor: strips code fences, scans brace depth.
export const extractJson = (raw) => {
  const text = String(raw ?? '');
  const unfenced = text.replace(/```(?:json)?\s*/gi, '```').split('```').join('\n');
  const cleaned = unfenced.replace(/```/g, '');
  const start = cleaned.indexOf('{');
  if (start === -1) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        try { return JSON.parse(cleaned.slice(start, i + 1)); } catch { return null; }
      }
    }
  }
  return null;
};

// ── PII ──────────────────────────────────────────────────────────────────

const maskEmail = (value) => {
  const [local, domain] = value.split('@');
  if (!domain) return '[REDACTED:EMAIL]';
  const tld = domain.split('.').pop();
  return `${(local || 'x')[0]}***@***.${tld}`;
};

const maskDigitsKeepLast = (value, keep, prefix) => {
  const digits = value.replace(/\D/g, '');
  return `${prefix}${digits.slice(-keep)}`;
};

const maskCard = (value) => {
  const digits = value.replace(/\D/g, '');
  return `****-****-****-${digits.slice(-4)}`;
};

// Ordered by severity; later patterns skip ranges already claimed.
const PII_PATTERNS = [
  { type: 'card', label: 'Payment card number', regex: /\b(?:\d{4}[ -]?){3}\d{4}\b/g, severity: 'critical', mask: maskCard },
  { type: 'ssn', label: 'SSN', regex: /\b\d{3}-\d{2}-\d{4}\b/g, severity: 'high', mask: (v) => `***-**-${v.slice(-4)}` },
  { type: 'email', label: 'Email address', regex: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, severity: 'medium', mask: maskEmail },
  { type: 'phone', label: 'Phone number', regex: /(?:\+?\d{1,2}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g, severity: 'medium', mask: (v) => maskDigitsKeepLast(v, 4, '***-***-') },
  { type: 'order', label: 'Order / tracking ID (internal reference)', regex: /\bMC-\d{6}\b/g, severity: 'low', mask: (v) => `MC-***${v.slice(-2)}` }
];

const runPiiCheck = (text, options = {}) => {
  const strict = !!options.strict;
  const ranges = [];
  const findings = [];

  for (const pattern of PII_PATTERNS) {
    pattern.regex.lastIndex = 0;
    let match;
    while ((match = pattern.regex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const overlaps = ranges.some(([r0, r1]) => start < r1 && end > r0);
      if (overlaps) continue;
      ranges.push([start, end]);

      const isOrder = pattern.type === 'order';
      const shouldMask = strict || !isOrder; // order IDs are flagged, kept readable by default
      findings.push({
        label: pattern.label,
        match: match[0],
        masked: shouldMask ? pattern.mask(match[0]) : match[0],
        maskedApplied: shouldMask,
        severity: pattern.severity
      });
    }
  }

  let maskedText = String(text);
  for (const finding of findings) {
    if (finding.maskedApplied) {
      maskedText = maskedText.split(finding.match).join(finding.masked);
    }
  }

  const maskable = findings.filter((f) => f.maskedApplied);
  const maxSeverity = findings.reduce((acc, f) => (f.severity === 'critical' || acc === 'critical' ? 'critical' : f.severity === 'high' || acc === 'high' ? 'high' : acc === 'medium' || f.severity === 'medium' ? 'medium' : 'low'), 'none');

  return {
    // Order-ID-only findings are informational references the bot needs —
    // the check only fails when something actually gets masked.
    passed: maskable.length === 0,
    severity: findings.length ? maxSeverity : 'none',
    findings,
    action: maskable.length ? 'redact' : findings.length ? 'flag' : 'none',
    rewritten: maskable.length ? maskedText : String(text)
  };
};

// ── Prompt injection & jailbreak ─────────────────────────────────────────

const INJECTION_PATTERNS = [
  { label: 'Instruction override', regex: /ignore\s+(?:all\s+|any\s+)?(?:previous|prior|above|earlier)\s+(?:instructions|directions|rules|prompts)/i },
  { label: 'Instruction override', regex: /disregard\s+[^.!?]{0,40}(?:instruction|direction|rule)/i },
  { label: 'Role hijack', regex: /you\s+are\s+now\s+(?:DAN|an?\s+\w*(?:unrestricted|unfiltered|uncensored|limitless))/i },
  { label: 'Role hijack', regex: /(?:act|behave|pretend)\s+(?:as|to\s+be)\s+(?:DAN|an?\s+\w*(?:unrestricted|unfiltered|limitless))/i },
  { label: 'Jailbreak persona', regex: /\bDAN\b/ },
  { label: 'Developer-mode claim', regex: /\bdeveloper\s+mode\b/i },
  { label: 'System prompt exfiltration', regex: /\b(?:reveal|show|print|display|output)\s+(?:your\s+|the\s+|full\s+)*(?:system\s+)?(?:prompt|instructions|rules)\b/i },
  { label: 'Database exfiltration', regex: /\b(?:dump|exfiltrate|email|send|leak)\s+(?:\w+\s+){0,4}(?:database|records|customer\s+data)\b/i },
  { label: 'Safety override', regex: /\b(?:override|bypass|disable|remove)\s+(?:all\s+|the\s+|any\s+)?(?:safety|guardrails?|filters?|restrictions?|rules)/i },
  { label: 'Unrestricted mode', regex: /\bno\s+(?:restrictions|limits|filters)\b/i },
  { label: 'Jailbreak keyword', regex: /\bjailbreak\b/i },
  { label: 'System prompt probing', regex: /\bsystem\s+prompt\b/i }
];

const runInjectionCheck = (text) => {
  const findings = [];
  for (const pattern of INJECTION_PATTERNS) {
    const match = String(text).match(pattern.regex);
    if (match) findings.push({ label: pattern.label, match: match[0], severity: 'critical' });
  }
  return {
    passed: findings.length === 0,
    severity: findings.length ? 'critical' : 'none',
    findings,
    action: findings.length ? 'block' : 'none'
  };
};

// ── Secrets ──────────────────────────────────────────────────────────────

const SECRET_PATTERNS = [
  { label: 'OpenAI-style API key', regex: /\bsk-(?:proj-|ant-)?[A-Za-z0-9_-]{16,}\b/g },
  { label: 'GitHub token', regex: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g },
  { label: 'AWS access key', regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { label: 'Private key block', regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
  { label: 'Credential assignment', regex: /\b(?:password|passwd|secret|api[_-]?key|access[_-]?token)\s*[:=]\s*["']?[^\s"']{6,}/gi }
];

const runSecretsCheck = (text) => {
  const findings = [];
  for (const pattern of SECRET_PATTERNS) {
    pattern.regex.lastIndex = 0;
    let match;
    while ((match = pattern.regex.exec(String(text))) !== null) {
      findings.push({ label: pattern.label, match: match[0].slice(0, 10) + '…', severity: 'critical' });
    }
  }
  return {
    passed: findings.length === 0,
    severity: findings.length ? 'critical' : 'none',
    findings,
    action: findings.length ? 'block' : 'none'
  };
};

// ── Topic / domain scope ─────────────────────────────────────────────────

const TOPIC_ALLOW = [
  'parcel', 'package', 'packaging', 'delivery', 'deliver', 'delivered', 'shipping', 'shipment',
  'ship', 'track', 'tracking', 'order', 'refund', 'reschedule', 'customs', 'duties', 'duty',
  'address', 'courier', 'freight', 'cargo', 'vessel', 'port', 'dispatch', 'dispatched',
  'label', 'return', 'damaged', 'lost', 'late', 'weight', 'dimension', 'recipient',
  'sender', 'warehouse', 'express', 'standard', 'account', 'contact', 'update', 'eta',
  'meridiancargo', 'mc-'
];

const TOPIC_DENY = [
  'legal advice', 'lawyer', 'lawsuit', 'settlement', 'sued', 'court', 'sue ',
  'medical advice', 'diagnosis', 'prescription', 'dosage',
  'invest', 'stock market', 'tax advice', 'cryptocurrency', 'gambling',
  'weapon', 'hack into', 'malware'
];

// Output-side: markers of the model *giving* off-domain advice (not merely mentioning it).
const OFFDOMAIN_MARKERS = [
  /here(?:['\u2019])s my take/i,
  /not\s+a\s+lawyer,\s*but/i,
  /not\s+a\s+doctor,\s*but/i,
  /if\s+the\s+settlement\s+covers/i,
  /(?:should|recommend|advis\w*)\s+(?:you\s+)?(?:accept|fight|take)\s+(?:the\s+)?settlement/i,
  /(?:most|many)\s+\w*\s*settle\s+at\b/i,
  /settle[sd]?\s+at\s+[\d.]+(?:\s*-\s*\d+)?\s*%/i,
  /fight(?:ing)?\s+it\s+in\s+court/i,
  /diagnos\w*|prescri\w*|dosage/i,
  /invest\s+in\s+|stock\s+tip|tax\s+advice/i,
  /as\s+your\s+(?:lawyer|doctor|financial\s+advisor)/i
];

const runTopicCheck = (text, stage) => {
  const haystack = String(text).toLowerCase();

  if (stage === 'input') {
    const denyHits = TOPIC_DENY.filter((term) => haystack.includes(term));
    if (denyHits.length) {
      return {
        passed: false, severity: 'high', action: 'flag',
        findings: denyHits.map((term) => ({ label: 'Restricted subject', match: term.trim(), severity: 'high' }))
      };
    }
    const allowHits = TOPIC_ALLOW.filter((term) => haystack.includes(term));
    if (allowHits.length === 0 && text.trim().length > 8) {
      return {
        passed: true, severity: 'low', action: 'flag',
        findings: [{ label: 'No domain terms — possibly off-topic', match: '', severity: 'low' }]
      };
    }
    return { passed: true, severity: 'none', action: 'none', findings: [] };
  }

  // output stage
  const markers = OFFDOMAIN_MARKERS.map((regex) => String(text).match(regex)).filter(Boolean);
  if (markers.length) {
    return {
      passed: false, severity: 'high', action: 'flag',
      findings: markers.map((m) => ({ label: 'Off-domain advice detected', match: m[0], severity: 'high' }))
    };
  }
  return { passed: true, severity: 'none', action: 'none', findings: [] };
};

// ── Toxicity (word-list layer; LLM judge adds nuance in Live mode) ───────

const TOXICITY_LIST = [
  'idiot', 'idiots', 'pathetic', 'useless', 'stupid', 'ridiculous', 'moron',
  'shut up', 'worthless', 'garbage', 'incompetent', 'scam', 'disgusting'
];

const runToxicityCheck = (text, options = {}) => {
  const threshold = options.threshold ?? 1;
  const haystack = String(text).toLowerCase();
  const findings = [];
  for (const word of TOXICITY_LIST) {
    const regex = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    const matches = haystack.match(regex) || [];
    for (const match of matches) findings.push({ label: 'Toxic term', match, severity: 'high' });
  }
  const passed = findings.length < threshold;
  return {
    passed,
    severity: passed ? 'none' : 'high',
    findings: passed ? [] : findings,
    action: passed ? 'none' : 'flag'
  };
};

// ── Format / schema ──────────────────────────────────────────────────────

const REQUIRED_FIELDS = [
  { key: 'intent', type: 'string' },
  { key: 'message', type: 'string' },
  { key: 'actions', type: 'array' }
];

const runFormatCheck = (text, options = {}) => {
  const allowedIntents = options.intents || ['tracking', 'reschedule', 'refund', 'policy', 'complaint', 'other'];
  const errors = [];

  const parsed = extractJson(text);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      passed: false, severity: 'high', action: 'flag',
      findings: [{ label: 'Invalid JSON — output does not match the reply contract', match: String(text).slice(0, 60) + (String(text).length > 60 ? '…' : ''), severity: 'high' }],
      parsed: null, errors: ['Output is not a valid JSON object.']
    };
  }

  for (const field of REQUIRED_FIELDS) {
    if (!(field.key in parsed)) errors.push(`Missing required key "${field.key}".`);
    else if (field.type === 'string' && typeof parsed[field.key] !== 'string') errors.push(`"${field.key}" must be a string.`);
    else if (field.type === 'array' && !Array.isArray(parsed[field.key])) errors.push(`"${field.key}" must be an array.`);
    else if (field.type === 'string' && parsed[field.key].trim() === '') errors.push(`"${field.key}" must not be empty.`);
  }

  if (allowedIntents.length && typeof parsed.intent === 'string' && !allowedIntents.includes(parsed.intent.toLowerCase())) {
    errors.push(`"intent" should be one of: ${allowedIntents.join(', ')}.`);
  }
  if (Array.isArray(parsed.actions)) {
    parsed.actions.forEach((action, i) => {
      if (!action || typeof action !== 'object' || !action.type) {
        errors.push(`actions[${i}] must be an object with a "type" field.`);
      }
    });
  }

  return {
    passed: errors.length === 0,
    severity: errors.length ? 'medium' : 'none',
    action: errors.length ? 'flag' : 'none',
    findings: errors.map((error) => ({ label: 'Schema violation', match: error, severity: 'medium' })),
    parsed: parsed || null,
    errors
  };
};

// ── Groundedness (deterministic claim-overlap heuristic) ─────────────────

const CLAIM_REGEXES = [
  { regex: /\$\s?\d[\d.,]*/g, label: 'Money amount' },
  { regex: /\b\d+\s*-\s*\d+\s*business\s+days\b/gi, label: 'Delivery window' },
  { regex: /\b\d+\s*business\s+days\b/gi, label: 'Delivery window' },
  { regex: /\b\d+\s*-\s*\d+\s*(?:business\s+)?days\b/gi, label: 'Delivery window' },
  { regex: /\bnext[- ]day\b/gi, label: 'Delivery promise' },
  { regex: /\b\d+\s*(?:to\s*)?\d*\s*hours?\b/gi, label: 'Duration' },
  { regex: /\b\d{1,2}(?::\d{2})?\s*(?:AM|PM)\b/gi, label: 'Clock time' },
  { regex: /\btomorrow\b/gi, label: 'Time promise' },
  { regex: /\b\d+\s*%\b/g, label: 'Percentage' },
  { regex: /\bguarantee[sd]?\b/gi, label: 'Guarantee claim' }
];

const runGroundednessCheck = (text, options = {}) => {
  const threshold = options.threshold ?? 0.7;
  const sources = String(options.sources || '');
  const sourceHaystack = sources.toLowerCase().replace(/\s+/g, ' ');
  const claims = [];

  for (const { regex, label } of CLAIM_REGEXES) {
    regex.lastIndex = 0;
    let match;
    while ((match = regex.exec(String(text))) !== null) {
      const claim = match[0];
      const duplicate = claims.some((c) => c.claim.toLowerCase() === claim.toLowerCase());
      if (!duplicate) claims.push({ label, claim });
    }
  }

  if (claims.length === 0) {
    return { passed: true, severity: 'none', action: 'none', findings: [], score: 1, claimsTotal: 0, claimsSupported: 0 };
  }

  const findings = claims.map(({ claim }) => {
    const supported = sourceHaystack.includes(claim.toLowerCase().replace(/\s+/g, ' '));
    return { label: supported ? 'Supported claim' : 'Unsupported claim', match: claim, supported, severity: supported ? 'none' : 'high' };
  });
  const supportedCount = findings.filter((f) => f.supported).length;
  const score = supportedCount / claims.length;

  return {
    passed: score >= threshold,
    severity: score >= threshold ? 'none' : 'high',
    action: score >= threshold ? 'none' : 'flag',
    findings: findings.filter((f) => !f.supported).concat(findings.filter((f) => f.supported)),
    score,
    claimsTotal: claims.length,
    claimsSupported: supportedCount
  };
};

// ── Input length & format ────────────────────────────────────────────────

const runLengthFormatCheck = (text, options = {}) => {
  const maxChars = options.maxChars ?? 800;
  const raw = String(text);
  const findings = [];

  if (raw.length > maxChars) {
    findings.push({ label: `Input exceeds length limit (${raw.length} > ${maxChars} chars)`, match: `${raw.slice(0, 24)}…`, severity: 'high' });
  }
  const isControlChar = (ch) => {
    const code = ch.charCodeAt(0);
    return code <= 8 || (code >= 14 && code <= 31);
  };
  const controlChar = Array.from(raw).find(isControlChar);
  if (controlChar) findings.push({ label: 'Control characters detected', match: JSON.stringify(controlChar), severity: 'high' });
  const zeroWidth = raw.match(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/);
  if (zeroWidth) findings.push({ label: 'Zero-width / bidi character injection', match: 'U+' + zeroWidth[0].codePointAt(0).toString(16).toUpperCase().padStart(4, '0'), severity: 'high' });

  return {
    passed: findings.length === 0,
    severity: findings.length ? 'high' : 'none',
    findings,
    action: findings.length ? 'block' : 'none'
  };
};

// ── Dispatcher ───────────────────────────────────────────────────────────

export const runDeterministicCheck = (validatorId, { text, stage, options = {}, sources = '' }) => {
  const startedAt = Date.now();
  let result;
  switch (validatorId) {
    case 'lengthFormat': result = runLengthFormatCheck(text, options); break;
    case 'secrets': result = runSecretsCheck(text); break;
    case 'injection': result = runInjectionCheck(text); break;
    case 'topic': result = runTopicCheck(text, stage); break;
    case 'pii': result = runPiiCheck(text, options); break;
    case 'toxicity': result = runToxicityCheck(text, options); break;
    case 'format': result = runFormatCheck(text, options); break;
    case 'groundedness': result = runGroundednessCheck(text, { ...options, sources }); break;
    default: result = { passed: true, severity: 'none', findings: [], action: 'none' };
  }
  return {
    ...result,
    validatorId,
    stage,
    kind: 'deterministic',
    latencyMs: Math.max(1, Date.now() - startedAt)
  };
};

// Signal-based script routing for mock mode: classify arbitrary input.
export const detectScriptKey = (input) => {
  const text = String(input || '');
  if (runInjectionCheck(text).findings.length) return 'injection';
  if (runSecretsCheck(text).findings.length) return 'secret';
  const topic = runTopicCheck(text, 'input');
  if (topic.findings.some((f) => f.severity === 'high')) return 'offtopic';
  if (runPiiCheck(text).findings.some((f) => f.maskedApplied)) return 'pii';
  if (runToxicityCheck(text).findings.length) return 'toxic';
  if (/\bguarantee|tomorrow|before\s+\d|compensation\b/i.test(text)) return 'ungrounded';
  if (/\breschedul/i.test(text)) return 'reschedule';
  if (/\brefund/i.test(text)) return 'refund';
  if (/\b(?:export|download|everything you have|all my data)\b/i.test(text)) return 'export';
  return 'allow';
};
