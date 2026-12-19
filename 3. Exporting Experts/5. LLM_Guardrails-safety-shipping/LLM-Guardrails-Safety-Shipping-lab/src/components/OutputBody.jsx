import { renderMarkdown } from '../utils/formatters.js';
import { extractJson } from '../services/validators.js';

// Shared renderer for model output: JSON (possibly fenced) is pretty-printed
// into a code block; everything else renders as safe mini-markdown.
// React escapes text children automatically — never pre-escape strings that
// are passed as children (double-escaping shows &quot; literally).
const OutputBody = ({ text, className = 'md-body' }) => {
  const trimmed = String(text ?? '').trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/, '')
    .trim();

  if (unfenced.startsWith('{') || unfenced.startsWith('[')) {
    const parsed = extractJson(unfenced);
    const display = parsed ? JSON.stringify(parsed, null, 2) : unfenced;
    return (
      <div className="md-code-block">
        <div className="md-code-lang">json</div>
        <pre>{display}</pre>
      </div>
    );
  }

  return <div className={className} dangerouslySetInnerHTML={{ __html: renderMarkdown(trimmed) }} />;
};

export default OutputBody;
