import React, { useState, useRef } from 'react';
import { Upload, FileWarning, CheckCircle2, AlertCircle } from 'lucide-react';

const API_URL = 'http://localhost:8000/predict';

function App() {
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file (JPG, PNG).');
      return;
    }
    setError(null);
    setSelectedImage(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const handleAnalyze = async () => {
    if (!selectedImage) return;

    setIsAnalyzing(true);
    setError(null);

    const formData = new FormData();
    formData.append('image', selectedImage);

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Prediction failed');
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>Chest X-Ray Intelligence</h1>
        <p>AI-Powered Diagnostic Assistance for COVID-19, Pneumonia, and Normal Cases</p>
      </header>

      <main className="main-content">
        <div className="upload-card">
          <div
            className={`drop-zone ${selectedImage ? 'has-preview' : ''}`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current.click()}
          >
            {previewUrl ? (
              <img src={previewUrl} alt="X-Ray Preview" />
            ) : (
              <div className="drop-zone-content">
                <Upload className="upload-icon" />
                <p>Drag & Drop X-Ray Image or <strong>Browse</strong></p>
                <span style={{ fontSize: '0.8rem', marginTop: '0.5rem' }}>Supports JPG, PNG</span>
              </div>
            )}
          </div>

          <input
            type="file"
            hidden
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
          />

          {error && (
            <div className="error-msg" style={{ color: 'var(--error)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={18} /> {error}
            </div>
          )}

          <button
            className="analyze-btn"
            onClick={handleAnalyze}
            disabled={!selectedImage || isAnalyzing}
          >
            {isAnalyzing ? (
              <><span className="loader"></span>Analyzing X-Ray...</>
            ) : 'Run Analysis'}
          </button>
        </div>

        {result && (
          <div className="results-card">
            <div className="result-main">
              <span className="result-label">Diagnosis Result</span>
              <div className="result-value" style={{
                color: result.label === 'Normal' ? 'var(--accent)' : 'var(--warning)'
              }}>
                {result.label}
              </div>
              <div className="confidence-label">
                Confidence Score: {result.confidence}%
              </div>
              <div className="confidence-gauge">
                <div
                  className="gauge-fill"
                  style={{
                    width: `${result.confidence}%`,
                    backgroundColor: result.label === 'Normal' ? 'var(--accent)' : 'var(--warning)'
                  }}
                ></div>
              </div>
              <p style={{ marginTop: '1rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                <CheckCircle2 size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                Analysis completed successfully via CNN Model
              </p>
            </div>

            <div className="other-preds">
              <span className="result-label">Probability Distribution</span>
              {Object.entries(result.predictions).map(([label, value]) => (
                <div key={label} className="pred-item">
                  <div className="pred-info">
                    <span>{label}</span>
                    <span>{value}%</span>
                  </div>
                  <div className="pred-bar">
                    <div className="pred-fill" style={{ width: `${value}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer style={{ marginTop: '4rem', color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center' }}>
        <p>© 2026 Advanced Medical Analysis Systems</p>
        <p style={{ fontSize: '0.75rem', marginTop: '0.5rem' }}>Disclaimer: This is an AI-assisted tool and should not replace professional medical advice.</p>
      </footer>
    </div>
  );
}

export default App;
