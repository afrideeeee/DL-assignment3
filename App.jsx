import { useState, useRef } from 'react'
import { Upload, X, Check, Image as ImageIcon, Loader2 } from 'lucide-react'
import './App.css'

function App() {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [prediction, setPrediction] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const fileInputRef = useRef(null)

  const handleFileSelect = (e) => {
    const selected = e.target.files[0]
    if (selected) processFile(selected)
  }

  const processFile = (selectedFile) => {
    if (!selectedFile.type.startsWith('image/')) {
      setError('Please upload an image file.')
      return
    }
    
    setFile(selectedFile)
    setPreview(URL.createObjectURL(selectedFile))
    setPrediction(null)
    setError(null)
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile) processFile(droppedFile)
  }

  const clearSelection = () => {
    setFile(null)
    setPreview(null)
    setPrediction(null)
    setError(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handlePredict = async () => {
    if (!file) return

    setLoading(true)
    setError(null)

    const formData = new FormData()
    formData.append('image', file)

    try {
      const response = await fetch('http://127.0.0.1:5000/predict', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        throw new Error(`Server error: ${response.statusText}`)
      }

      const data = await response.json()
      if (data.error) {
        throw new Error(data.error)
      }
      
      setPrediction(data)
    } catch (err) {
      console.error(err)
      setError(err.message || 'Failed to get prediction')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container">
      <h1>Action Recognition</h1>
      <p style={{ color: '#888', marginBottom: '2rem' }}>
        Upload an image to classify the action.
      </p>

      <div className="card">
        {!preview ? (
          <div 
            className="upload-zone"
            onClick={() => fileInputRef.current.click()}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          >
            <Upload size={48} color="#646cff" style={{ marginBottom: '1rem' }} />
            <p style={{ fontSize: '1.2rem', fontWeight: 500 }}>
              Click to upload or drag and drop
            </p>
            <p style={{ fontSize: '0.9rem', color: '#666' }}>
              Supports JPG, PNG, WEBP
            </p>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileSelect} 
              accept="image/*" 
              style={{ display: 'none' }} 
            />
          </div>
        ) : (
          <div className="preview-container">
            <div style={{ position: 'relative', display: 'inline-block' }}>
              <img src={preview} alt="Preview" className="preview-image" />
              <button 
                onClick={clearSelection}
                style={{
                  position: 'absolute',
                  top: '1rem',
                  right: '1rem',
                  background: 'rgba(0,0,0,0.6)',
                  padding: '0.5rem',
                  borderRadius: '50%',
                  backdropFilter: 'blur(4px)'
                }}
              >
                <X size={20} color="white" />
              </button>
            </div>

            <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'center', gap: '1rem' }}>
              {!prediction && (
                <button 
                  onClick={handlePredict} 
                  disabled={loading}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    background: loading ? '#333' : '#646cff',
                    padding: '0.8rem 2rem'
                  }}
                >
                  {loading ? (
                    <>
                      <Loader2 className="spin" size={20} /> Analyzing...
                    </>
                  ) : (
                    <>
                      <ImageIcon size={20} /> Analyze Action
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        )}

        {error && (
          <div style={{ 
            marginTop: '1.5rem', 
            padding: '1rem', 
            background: 'rgba(255, 77, 77, 0.1)', 
            border: '1px solid rgba(255, 77, 77, 0.3)',
            borderRadius: '8px',
            color: '#ff4d4d'
          }}>
            {error}
          </div>
        )}

        {prediction && (
          <div style={{ marginTop: '2rem', animation: 'fadeIn 0.5s ease' }}>
            <h3 style={{ color: '#888', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
              Prediction
            </h3>
            <div className="result-badge">
              {prediction.prediction}
            </div>
            {prediction.confidence && (
              <p style={{ marginTop: '0.5rem', color: '#666', fontSize: '0.9rem' }}>
                Confidence: {prediction.confidence}
              </p>
            )}
            <div style={{ marginTop: '2rem' }}>
              <button onClick={clearSelection} style={{ background: 'transparent', border: '1px solid #333' }}>
                Analyze Another
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
