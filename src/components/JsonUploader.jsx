import { useState, useEffect, useRef } from 'react';
import styles from './JsonUploader.module.css';

const STORAGE_KEY = 'uploadedJson';

function formatTimestamp(isoString) {
  const date = new Date(isoString);
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function JsonUploader() {
  const [filename, setFilename] = useState(null);
  const [uploadedAt, setUploadedAt] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  // Restore previous upload info from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.filename && parsed.uploadedAt) {
          setFilename(parsed.filename);
          setUploadedAt(parsed.uploadedAt);
        }
      }
    } catch {
      // Ignore corrupted storage
    }
  }, []);

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target.result;
        JSON.parse(text); // Validate JSON

        const uploadedAt = new Date().toISOString();
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ filename: file.name, content: text, uploadedAt })
        );

        setFilename(file.name);
        setUploadedAt(uploadedAt);
      } catch {
        setError('Invalid JSON file. Please upload a valid .json file.');
        setFilename(null);
        setUploadedAt(null);
      }
    };
    reader.readAsText(file);

    // Reset input so the same file can be re-uploaded if needed
    e.target.value = '';
  }

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>JSON Upload</h2>
          <p className={styles.subtitle}>Upload a JSON file to save it locally in your browser.</p>
        </div>
      </div>

      <div className={styles.uploadRow}>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className={styles.hiddenInput}
          aria-label="Upload JSON file"
        />
        <button
          className={styles.button}
          onClick={() => fileInputRef.current?.click()}
        >
          Upload JSON
        </button>

        {filename && uploadedAt && (
          <div className={styles.fileInfo}>
            <span className={styles.fileIcon}>&#x1F4C4;</span>
            <div>
              <p className={styles.fileName}>{filename}</p>
              <p className={styles.uploadTime}>Uploaded {formatTimestamp(uploadedAt)}</p>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className={styles.errorBox} role="alert">
          <span className={styles.errorIcon}>!</span>
          {error}
        </div>
      )}
    </div>
  );
}
