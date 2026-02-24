import { useState, useEffect, useRef } from 'react';
import styles from './JsonUploader.module.css';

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

function validateFile(text, accept) {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('The file is empty.');

  if (accept === 'json') {
    JSON.parse(trimmed); // throws if invalid
  } else if (accept === 'csv') {
    const rows = trimmed.split('\n');
    if (rows.length === 0) throw new Error('The CSV file has no rows.');
    if (rows[0].split(',').length === 0) throw new Error('The CSV file has no columns.');
  }
}

/**
 * Generic file upload card.
 *
 * Props:
 *   title       - Card heading (e.g. "Digital Box JSON")
 *   subtitle    - Short description shown below the heading
 *   storageKey  - localStorage key to persist the upload under
 *   accept      - "json" | "csv"
 */
export default function FileUploader({ title, subtitle, storageKey, accept = 'json' }) {
  const [filename, setFilename] = useState(null);
  const [uploadedAt, setUploadedAt] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const acceptAttr = accept === 'json' ? '.json,application/json' : '.csv,text/csv';
  const buttonLabel = accept === 'json' ? 'Upload JSON' : 'Upload CSV';
  const errorFallback = `Invalid ${accept.toUpperCase()} file. Please upload a valid .${accept} file.`;

  // Restore previous upload from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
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
  }, [storageKey]);

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target.result;
        validateFile(text, accept);

        const now = new Date().toISOString();
        localStorage.setItem(
          storageKey,
          JSON.stringify({ filename: file.name, content: text, uploadedAt: now })
        );

        setFilename(file.name);
        setUploadedAt(now);
      } catch (err) {
        setError(err.message || errorFallback);
        setFilename(null);
        setUploadedAt(null);
      }
    };
    reader.readAsText(file);

    // Reset so the same file can be re-uploaded
    e.target.value = '';
  }

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>{title}</h2>
          <p className={styles.subtitle}>{subtitle}</p>
        </div>
      </div>

      <div className={styles.uploadRow}>
        <input
          ref={fileInputRef}
          type="file"
          accept={acceptAttr}
          onChange={handleFileChange}
          className={styles.hiddenInput}
          aria-label={`Upload ${accept.toUpperCase()} file for ${title}`}
        />
        <button
          className={styles.button}
          onClick={() => fileInputRef.current?.click()}
        >
          {buttonLabel}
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
