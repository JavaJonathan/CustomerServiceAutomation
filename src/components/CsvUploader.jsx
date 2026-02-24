import { useState, useEffect, useRef } from 'react';
import styles from './JsonUploader.module.css';

const STORAGE_KEY = 'uploadedCsv';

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

function validateCsv(text) {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('The CSV file is empty.');
  const rows = trimmed.split('\n');
  if (rows.length === 0) throw new Error('The CSV file has no rows.');
  const colCount = rows[0].split(',').length;
  if (colCount === 0) throw new Error('The CSV file has no columns.');
}

export default function CsvUploader() {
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
        validateCsv(text);

        const uploadedAt = new Date().toISOString();
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ filename: file.name, content: text, uploadedAt })
        );

        setFilename(file.name);
        setUploadedAt(uploadedAt);
      } catch (err) {
        setError(err.message || 'Invalid CSV file. Please upload a valid .csv file.');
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
          <h2 className={styles.title}>CSV Upload</h2>
          <p className={styles.subtitle}>Upload a CSV file to save it locally in your browser.</p>
        </div>
      </div>

      <div className={styles.uploadRow}>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          className={styles.hiddenInput}
          aria-label="Upload CSV file"
        />
        <button
          className={styles.button}
          onClick={() => fileInputRef.current?.click()}
        >
          Upload CSV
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
