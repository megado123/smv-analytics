import React, { useCallback, useState } from 'react';

interface DropZoneProps {
  onFilesSelected: (files: File[]) => void;
  maxFiles?: number;
}

const ACCEPTED_TYPES = [
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];
const ACCEPTED_EXTENSION = '.xlsx';

/**
 * Drag-and-drop file upload zone that accepts up to 2 xlsx files.
 */
export function DropZone({ onFilesSelected, maxFiles = 2 }: DropZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const validateFiles = useCallback(
    (files: FileList | File[]): File[] => {
      const valid: File[] = [];
      const fileArray = Array.from(files);

      for (const file of fileArray) {
        if (
          !ACCEPTED_TYPES.includes(file.type) &&
          !file.name.endsWith(ACCEPTED_EXTENSION)
        ) {
          setError(`"${file.name}" is not an xlsx file. Only Excel files are accepted.`);
          return [];
        }
        valid.push(file);
      }

      if (valid.length > maxFiles) {
        setError(`Please upload at most ${maxFiles} files.`);
        return [];
      }

      setError(null);
      return valid;
    },
    [maxFiles]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const files = validateFiles(e.dataTransfer.files);
      if (files.length > 0) {
        setSelectedFiles(files);
        onFilesSelected(files);
      }
    },
    [validateFiles, onFilesSelected]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragOver(false);
  }, []);

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) {
        const files = validateFiles(e.target.files);
        if (files.length > 0) {
          setSelectedFiles(files);
          onFilesSelected(files);
        }
      }
    },
    [validateFiles, onFilesSelected]
  );

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      style={{
        border: `2px dashed ${isDragOver ? '#4f46e5' : '#d1d5db'}`,
        borderRadius: '12px',
        padding: '3rem',
        textAlign: 'center',
        backgroundColor: isDragOver ? '#eef2ff' : '#f9fafb',
        transition: 'all 0.2s ease',
        cursor: 'pointer',
      }}
    >
      <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>
        📂 Drag & drop your Excel files here
      </p>
      <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>
        or click to browse (up to {maxFiles} .xlsx files)
      </p>

      <input
        type="file"
        accept=".xlsx"
        multiple
        onChange={handleFileInput}
        style={{ marginTop: '1rem' }}
      />

      {error && (
        <p style={{ color: '#dc2626', marginTop: '1rem' }}>{error}</p>
      )}

      {selectedFiles.length > 0 && (
        <div style={{ marginTop: '1rem' }}>
          <p style={{ fontWeight: 'bold' }}>Selected files:</p>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {selectedFiles.map((f, i) => (
              <li key={i}>✅ {f.name}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
