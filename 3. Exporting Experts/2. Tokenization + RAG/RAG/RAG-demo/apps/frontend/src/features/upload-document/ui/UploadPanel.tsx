import { colors } from '@/shared/styles/tokens';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { Input } from '@/shared/ui/Input';
import { Spinner } from '@/shared/ui/Spinner';
import { Textarea } from '@/shared/ui/Textarea';
import { useUploadDocument } from '../model/useUploadDocument';
import * as styles from './UploadPanel.styles';

interface UploadPanelProps {
  onUploaded?: () => void | Promise<void>;
}

export function UploadPanel({ onUploaded }: UploadPanelProps) {
  const {
    uploadMode,
    setUploadMode,
    selectedFile,
    setSelectedFile,
    textName,
    setTextName,
    textContent,
    setTextContent,
    uploading,
    uploadStatus,
    submit,
  } = useUploadDocument(onUploaded);

  return (
    <Card title="1. Upload Documents">
      <div style={styles.modeToggle}>
        <Button
          variant={uploadMode === 'file' ? 'primary' : 'ghost'}
          onClick={() => setUploadMode('file')}
        >
          File Upload
        </Button>
        <Button
          variant={uploadMode === 'text' ? 'primary' : 'ghost'}
          onClick={() => setUploadMode('text')}
        >
          Paste Text
        </Button>
      </div>

      {uploadMode === 'file' ? (
        <Input
          type="file"
          accept=".txt,.md,.pdf"
          onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
          style={styles.fileInput}
        />
      ) : (
        <div>
          <Input
            type="text"
            placeholder="Document name..."
            value={textName}
            onChange={(e) => setTextName(e.target.value)}
            style={styles.nameInput}
          />
          <Textarea
            placeholder="Paste document content here..."
            value={textContent}
            onChange={(e) => setTextContent(e.target.value)}
            rows={5}
            style={styles.textarea}
          />
        </div>
      )}

      <Button
        onClick={submit}
        disabled={uploading}
        style={{ ...styles.submitButton, opacity: uploading ? 0.6 : 1 }}
      >
        {uploading ? (
          <>
            <Spinner />
            Indexing...
          </>
        ) : (
          'Upload & Index'
        )}
      </Button>

      {uploadStatus && (
        <p
          style={{
            ...styles.status,
            color: uploadStatus.startsWith('Error') ? colors.danger : colors.success,
          }}
        >
          {uploadStatus}
        </p>
      )}
    </Card>
  );
}
