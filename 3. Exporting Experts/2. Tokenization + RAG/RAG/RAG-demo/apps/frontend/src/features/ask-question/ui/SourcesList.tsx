import type { Source } from '@/entities/document';
import { formatSimilarity } from '@/shared/lib/format';
import { similarity, sourceExcerpt, sourceItem, sources } from './chat.styles';

const EXCERPT_LENGTH = 200;

interface SourcesListProps {
  sources: Source[];
}

export function SourcesList({ sources: sourceList }: SourcesListProps) {
  return (
    <div style={sources}>
      <strong>Retrieved Sources:</strong>
      {sourceList.map((source, index) => (
        <div key={index} style={sourceItem}>
          <div>
            <strong>{source.documentName}</strong>{' '}
            <span style={similarity}>(similarity: {formatSimilarity(source.similarity)})</span>
          </div>
          <div style={sourceExcerpt}>
            {`"${source.chunkContent.slice(0, EXCERPT_LENGTH)}${
              source.chunkContent.length > EXCERPT_LENGTH ? '...' : ''
            }"`}
          </div>
        </div>
      ))}
    </div>
  );
}
