import { useState } from 'react';
import { DropZone } from './components/Upload/DropZone';
import { Confirmation } from './components/Upload/Confirmation';
import { Dashboard } from './components/Dashboard/Dashboard';
import { uploadFiles } from './api/upload';
import { UploadResponse } from './types/finance';

type AppState = 'upload' | 'loading' | 'confirm' | 'charts';

function App() {
  const [state, setState] = useState<AppState>('upload');
  const [data, setData] = useState<UploadResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFilesSelected = async (files: File[]) => {
    setState('loading');
    setError(null);
    try {
      const result = await uploadFiles(files);
      setData(result);
      setState('confirm');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upload failed';
      setError(message);
      setState('upload');
    }
  };

  const handleConfirm = () => setState('charts');
  const handleCancel = () => {
    setData(null);
    setState('upload');
  };
  const handleReset = () => {
    setData(null);
    setState('upload');
  };

  if (state === 'charts' && data) {
    return <Dashboard data={data} onReset={handleReset} />;
  }

  return (
    <div style={{ maxWidth: '840px', margin: '2rem auto', padding: '0 1rem' }}>
      <h1 style={{ marginBottom: '0.5rem' }}>SMV Analytics</h1>
      <p style={{ color: '#6b7280', marginTop: 0 }}>
        Upload your QuickBooks Excel exports to generate the SMV monthly dashboard.
      </p>

      {state === 'upload' && (
        <>
          <DropZone onFilesSelected={handleFilesSelected} />
          {error && <p style={{ color: '#dc2626', marginTop: '1rem' }}>{error}</p>}
        </>
      )}

      {state === 'loading' && (
        <p style={{ textAlign: 'center', marginTop: '2rem' }}>⏳ Parsing files...</p>
      )}

      {state === 'confirm' && data && (
        <Confirmation data={data} onConfirm={handleConfirm} onCancel={handleCancel} />
      )}
    </div>
  );
}

export default App;
