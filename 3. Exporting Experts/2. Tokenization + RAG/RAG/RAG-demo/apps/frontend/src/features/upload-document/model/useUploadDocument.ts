import { useState } from 'react';
import { ragApi } from '@/shared/api/ragApi';
import type { UploadMode } from './types';

export function useUploadDocument(onUploaded?: () => void | Promise<void>) {
  const [uploadMode, setUploadMode] = useState<UploadMode>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [textName, setTextName] = useState('');
  const [textContent, setTextContent] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');

  async function submit(): Promise<void> {
    setUploading(true);
    setUploadStatus('');

    try {
      if (uploadMode === 'file' && selectedFile) {
        await ragApi.uploadFile(selectedFile);
        setUploadStatus(`"${selectedFile.name}" uploaded and indexed!`);
        setSelectedFile(null);
      } else if (uploadMode === 'text' && textName && textContent) {
        await ragApi.uploadText({ name: textName, text: textContent });
        setUploadStatus(`"${textName}" uploaded and indexed!`);
        setTextName('');
        setTextContent('');
      } else {
        setUploadStatus('Please provide a file or text content');
        setUploading(false);
        return;
      }

      await onUploaded?.();
    } catch (err) {
      setUploadStatus(`Error: ${err instanceof Error ? err.message : 'Upload failed'}`);
    } finally {
      setUploading(false);
    }
  }

  return {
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
  };
}
