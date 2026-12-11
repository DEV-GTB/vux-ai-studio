import { useState, useRef, useEffect } from 'react'
import {
  AlertCircle,
  Check,
  Download,
  Image as ImageIcon,
  Maximize2,
  RefreshCw,
  ScanEye,
  Sparkles,
  Upload,
  Wand2,
  X,
} from 'lucide-react'
import { apiUrl } from '../lib/api.js'

export function Image({ setCurrentPage: _setCurrentPage, username: _username }) {
  const [prompt, setPrompt] = useState('')
  const [generatedImage, setGeneratedImage] = useState(null)
  const [generatedImageType, setGeneratedImageType] = useState('image/png')
  const [isGenerating, setIsGenerating] = useState(false)
  const [progress, setProgress] = useState(0)
  const [imageHistory, setImageHistory] = useState([])
  const [selectedImage, setSelectedImage] = useState(null)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [imageZoom, setImageZoom] = useState(1)
  const [aspectRatio, setAspectRatio] = useState('1:1')
  const [quality, setQuality] = useState('high')
  const [stylePreset, setStylePreset] = useState('photorealistic')
  const [errorMessage, setErrorMessage] = useState('')
  const [visionImageUrl, setVisionImageUrl] = useState('')
  const [visionQuestion, setVisionQuestion] = useState('What objects are visible in this image?')
  const [visionReply, setVisionReply] = useState('')
  const [visionError, setVisionError] = useState('')
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false)
  const fileInputRef = useRef(null)
  const imageObjectUrls = useRef(new Set())

  useEffect(() => () => {
    imageObjectUrls.current.forEach((url) => URL.revokeObjectURL(url))
    imageObjectUrls.current.clear()
  }, [])

  useEffect(() => {
    const retainedUrls = new Set([
      generatedImage,
      selectedImage,
      ...imageHistory.map((image) => image.data),
    ].filter((value) => typeof value === 'string' && value.startsWith('blob:')))

    imageObjectUrls.current.forEach((url) => {
      if (!retainedUrls.has(url)) {
        URL.revokeObjectURL(url)
        imageObjectUrls.current.delete(url)
      }
    })
  }, [generatedImage, selectedImage, imageHistory])

  useEffect(() => {
    if (!lightboxOpen) return
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setLightboxOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [lightboxOpen])

  const aspectRatios = [
    { label: '1:1', value: '1:1', description: 'Square' },
    { label: '16:9', value: '16:9', description: 'Landscape' },
    { label: '9:16', value: '9:16', description: 'Portrait' },
    { label: '4:3', value: '4:3', description: 'Standard' },
    { label: '3:2', value: '3:2', description: 'Classic' },
    { label: '21:9', value: '21:9', description: 'Cinematic' },
  ]

  const qualityOptions = [
    { label: 'Fast', value: 'fast' },
    { label: 'Standard', value: 'standard' },
    { label: 'High', value: 'high' },
    { label: 'Ultra', value: 'ultra' },
  ]

  const stylePresets = [
    { label: 'Photo', value: 'photorealistic' },
    { label: 'Digital', value: 'digital-art' },
    { label: 'Anime', value: 'anime' },
    { label: '3D', value: '3d-render' },
    { label: 'Painting', value: 'oil-painting' },
  ]

  const samplePrompts = [
    'A futuristic AI studio with holographic displays and dark glass',
    'Cinematic cyberpunk cityscape at night with neon lights',
    'Serene Japanese garden with cherry blossoms and misty mountains',
    'Abstract geometric art with vibrant colors and dynamic shapes',
    'Underwater scene with bioluminescent creatures and coral reefs',
  ]

  const generateImage = async () => {
    if (!prompt.trim()) return

    setIsGenerating(true)
    setProgress(0)
    setGeneratedImage(null)
    setErrorMessage('')

    try {
      const progressInterval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 200)

      const response = await fetch(apiUrl('/api/image'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, aspectRatio, quality, stylePreset }),
      })

      clearInterval(progressInterval)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        console.error('Image generation error:', errorData)
        throw new Error(errorData.error || 'Failed to generate image')
      }

      const imageBlob = await response.blob()
      if (!imageBlob.type.startsWith('image/')) {
        throw new Error('The image service returned an unsupported file.')
      }
      const imageUrl = URL.createObjectURL(imageBlob)
      imageObjectUrls.current.add(imageUrl)
      setProgress(100)
      setGeneratedImage(imageUrl)
      setGeneratedImageType(imageBlob.type)

      const newImage = {
        id: Date.now(),
        data: imageUrl,
        mimeType: imageBlob.type,
        prompt,
        timestamp: new Date().toLocaleString(),
        aspectRatio,
        quality,
        stylePreset,
      }

      setImageHistory((prev) => [newImage, ...prev.slice(0, 11)])
    } catch (error) {
      console.error('Error generating image:', error)
      setErrorMessage(error.message || 'Failed to generate image. Please try again.')
    } finally {
      setIsGenerating(false)
      setProgress(0)
    }
  }

  const analyzeImage = async () => {
    if (!visionImageUrl.trim() || !visionQuestion.trim() || isAnalyzingImage) return
    setIsAnalyzingImage(true)
    setVisionError('')
    setVisionReply('')

    try {
      const response = await fetch(apiUrl('/api/vision'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: visionImageUrl.trim(), message: visionQuestion.trim() }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || 'Image understanding could not complete.')
      setVisionReply(data.reply || 'No response received.')
    } catch (error) {
      setVisionError(error.message || 'Image understanding could not complete.')
    } finally {
      setIsAnalyzingImage(false)
    }
  }

  const handleImageUpload = (event) => {
    const file = event.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (loadEvent) => setSelectedImage(loadEvent.target.result)
      reader.readAsDataURL(file)
    }
    event.target.value = ''
  }

  const downloadImage = (imageData, mimeType = 'image/png') => {
    try {
      const link = document.createElement('a')
      link.href = imageData
      const extension = mimeType.split('/')[1]?.replace('jpeg', 'jpg') || 'png'
      link.download = `vux-image.${extension}`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (error) {
      console.error('Error downloading image:', error)
      setErrorMessage('The image could not be downloaded. Please try again.')
    }
  }

  return (
    <div className="app-page">
      <div className="section-head" style={{ marginBottom: 22 }}>
        <div>
          <span className="eyebrow"><Sparkles size={13} /> Image Generation</span>
          <h1 style={{ marginTop: 8, fontSize: 30, fontWeight: 650 }}>Create an image</h1>
          <p className="section-desc">Describe the scene, choose a style, and VUX AI will render it.</p>
        </div>
        <span className="chip"><span className="chip-dot" /> Watermark-free output</span>
      </div>

      <div className="image-workbench">
        <aside className="panel image-controls" aria-label="Image settings">
          <div className="control-group">
            <label className="control-label" htmlFor="image-prompt">Prompt</label>
            <textarea
              id="image-prompt"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                  event.preventDefault()
                  generateImage()
                }
              }}
              placeholder="Describe the image you want to create…"
              className="field prompt-area"
              disabled={isGenerating}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
              <span className="field-help">Ctrl + Enter to generate</span>
              <span className="field-help">{prompt.length}/4000</span>
            </div>
          </div>

          <div className="control-group">
            <span className="control-label">Try a prompt</span>
            <div className="chip-row">
              {samplePrompts.map((sample, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setPrompt(sample)}
                  className="chip-btn"
                  title={sample}
                >
                  {sample.split(' ').slice(0, 3).join(' ')}…
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <span className="control-label">Aspect ratio</span>
            <div className="chip-row">
              {aspectRatios.map((ratio) => (
                <button
                  key={ratio.value}
                  type="button"
                  onClick={() => setAspectRatio(ratio.value)}
                  className={`chip-btn ${aspectRatio === ratio.value ? 'is-active' : ''}`}
                  title={ratio.description}
                >
                  {ratio.label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <span className="control-label">Quality</span>
            <div className="chip-row">
              {qualityOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setQuality(option.value)}
                  className={`chip-btn ${quality === option.value ? 'is-active' : ''}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <span className="control-label">Style</span>
            <div className="chip-row">
              {stylePresets.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setStylePreset(preset.value)}
                  className={`chip-btn ${stylePreset === preset.value ? 'is-active' : ''}`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <span className="control-label">Reference image</span>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            {selectedImage ? (
              <div style={{ position: 'relative', alignSelf: 'flex-start' }}>
                <img src={selectedImage} alt="Reference" style={{ maxHeight: 96, borderRadius: 9, border: '1px solid var(--vx-border)' }} />
                <button
                  type="button"
                  onClick={() => setSelectedImage(null)}
                  aria-label="Remove reference image"
                  style={{ position: 'absolute', top: -7, right: -7, width: 22, height: 22, display: 'grid', placeItems: 'center', borderRadius: '50%', border: 0, background: 'var(--vx-error)', color: '#fff', cursor: 'pointer' }}
                >
                  <X size={12} />
                </button>
              </div>
            ) : (
              <button type="button" className="btn btn-outline btn-sm" onClick={() => fileInputRef.current?.click()} style={{ alignSelf: 'flex-start' }}>
                <Upload size={14} /> Add reference
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={generateImage}
            disabled={isGenerating || !prompt.trim()}
            className="btn btn-primary btn-block"
            style={{ height: 46, marginTop: 2 }}
          >
            {isGenerating ? (
              <>
                <span className="image-spinner" aria-hidden="true" />
                Generating… {progress}%
              </>
            ) : (
              <>
                <Wand2 size={17} /> Generate image
              </>
            )}
          </button>

          {errorMessage && (
            <p role="alert" style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: '10px 12px', borderRadius: 9, border: '1px solid rgba(255,101,122,0.35)', background: 'rgba(255,101,122,0.08)', color: 'var(--vx-error)', fontSize: 12, lineHeight: 1.5 }}>
              <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              {errorMessage}
            </p>
          )}

          {isGenerating && (
            <div>
              <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 10.5, color: 'var(--vx-muted)' }}>
                <span>Reading prompt</span>
                <span>Rendering</span>
              </div>
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--vx-border-soft)', paddingTop: 12, display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--vx-muted)' }}>
            <span>{imageHistory.length} generated</span>
            <span style={{ textTransform: 'capitalize' }}>{quality} · {stylePreset.replace('-', ' ')}</span>
          </div>
        </aside>

        <section className="panel image-stage" aria-label="Image preview">
          <div className="image-preview">
            {generatedImage ? (
              <img
                src={generatedImage}
                alt={prompt || 'Generated image'}
                className="image-reveal"
                onClick={() => { setImageZoom(1); setLightboxOpen(true) }}
                style={{ cursor: 'zoom-in' }}
              />
            ) : (
              <div className="image-placeholder">
                {isGenerating ? (
                  <>
                    <span className="image-orbit" aria-hidden="true"><ImageIcon size={22} /></span>
                    <p style={{ marginTop: 14, fontSize: 13.5, color: 'var(--vx-text-2)' }}>Rendering your image…</p>
                    <p style={{ marginTop: 4, fontSize: 11.5 }}>This usually takes a few seconds.</p>
                  </>
                ) : (
                  <>
                    <ImageIcon aria-hidden="true" />
                    <p style={{ fontSize: 13.5, color: 'var(--vx-text-2)' }}>Your image will appear here</p>
                    <p style={{ marginTop: 4, fontSize: 11.5 }}>Write a prompt and press Generate image.</p>
                  </>
                )}
              </div>
            )}
          </div>

          {generatedImage && (
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 12 }}>
              <span className="chip"><Check size={12} style={{ color: 'var(--vx-success)' }} /> Ready · {aspectRatio}</span>
              <div style={{ marginLeft: 'auto', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => { setImageZoom(1); setLightboxOpen(true) }}>
                  <Maximize2 size={14} /> View
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedImage(generatedImage)}>
                  <RefreshCw size={14} /> Use as reference
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => downloadImage(generatedImage, generatedImageType)}>
                  <Download size={14} /> Download
                </button>
              </div>
            </div>
          )}

          <div style={{ marginTop: 20 }}>
            <div className="section-head" style={{ marginBottom: 10 }}>
              <div>
                <h2 className="section-title" style={{ fontSize: 16 }}>Recent generations</h2>
                <p className="section-desc" style={{ fontSize: 12 }}>Click any image to reopen it.</p>
              </div>
            </div>

            {imageHistory.length ? (
              <div className="gallery-grid stagger">
                {imageHistory.map((image) => (
                  <div
                    key={image.id}
                    className="gallery-item"
                    role="button"
                    tabIndex={0}
                    onClick={() => { setGeneratedImage(image.data); setGeneratedImageType(image.mimeType || 'image/png'); setPrompt(image.prompt) }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        setGeneratedImage(image.data)
                        setGeneratedImageType(image.mimeType || 'image/png')
                        setPrompt(image.prompt)
                      }
                    }}
                    aria-label={`Open image: ${image.prompt}`}
                    style={{ cursor: 'pointer' }}
                  >
                    <img src={image.data} alt={image.prompt} loading="lazy" />
                    <div className="gallery-actions">
                      <button type="button" onClick={(event) => { event.stopPropagation(); downloadImage(image.data, image.mimeType) }} aria-label="Download image">
                        <Download />
                      </button>
                      <button type="button" onClick={(event) => { event.stopPropagation(); setImageZoom(1); setLightboxOpen(true) }} aria-label="View full size">
                        <Maximize2 />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ padding: '26px 16px', border: '1px dashed var(--vx-border)', borderRadius: 12, textAlign: 'center', fontSize: 12.5, color: 'var(--vx-muted)' }}>
                Generated images will be collected here.
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="panel" style={{ marginTop: 22, padding: 22 }} aria-labelledby="vision-title">
        <div className="section-head" style={{ marginBottom: 14 }}>
          <div>
            <h2 id="vision-title" className="section-title" style={{ fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
              <ScanEye size={18} style={{ color: 'var(--vx-cyan)' }} /> Ask about an image
            </h2>
            <p className="section-desc">Paste a public HTTPS image URL and ask a question about what is in it.</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)', gap: 12 }} className="vision-grid">
          <div>
            <label className="field-label" htmlFor="vision-image-url">Image URL</label>
            <input
              id="vision-image-url"
              type="url"
              value={visionImageUrl}
              onChange={(event) => setVisionImageUrl(event.target.value)}
              placeholder="https://example.com/image.jpg"
              className="field"
              disabled={isAnalyzingImage}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="vision-image-question">Question</label>
            <input
              id="vision-image-question"
              value={visionQuestion}
              onChange={(event) => setVisionQuestion(event.target.value)}
              className="field"
              disabled={isAnalyzingImage}
            />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={analyzeImage}
            disabled={isAnalyzingImage || !visionImageUrl.trim() || !visionQuestion.trim()}
            className="btn btn-outline btn-sm"
          >
            <ScanEye size={14} /> {isAnalyzingImage ? 'Analyzing…' : 'Ask about image'}
          </button>
          {visionError && <span style={{ fontSize: 12, color: 'var(--vx-error)' }} role="alert">{visionError}</span>}
        </div>

        {visionReply && (
          <p className="whitespace-pre-wrap" style={{ marginTop: 12, padding: 14, borderRadius: 10, border: '1px solid var(--vx-border)', background: 'var(--vx-card-2)', fontSize: 13, lineHeight: 1.6 }} aria-live="polite">
            {visionReply}
          </p>
        )}
      </section>

      {lightboxOpen && generatedImage && (
        <div
          className="vx-fade"
          style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', flexDirection: 'column', background: 'rgba(2, 6, 14, 0.94)', padding: 16 }}
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingBottom: 12, borderBottom: '1px solid rgba(255,255,255,0.12)' }}>
            <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 13, color: '#eef4ff' }}>{prompt || 'Generated image'}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button type="button" onClick={() => setImageZoom((zoom) => Math.max(0.5, +(zoom - 0.25).toFixed(2)))} style={previewBtn} title="Zoom out" aria-label="Zoom out">−</button>
              <button type="button" onClick={() => setImageZoom(1)} style={{ ...previewBtn, minWidth: 56, fontSize: 11 }} title="Reset zoom">{Math.round(imageZoom * 100)}%</button>
              <button type="button" onClick={() => setImageZoom((zoom) => Math.min(3, +(zoom + 0.25).toFixed(2)))} style={previewBtn} title="Zoom in" aria-label="Zoom in">+</button>
              <button type="button" onClick={() => downloadImage(generatedImage, generatedImageType)} style={{ ...previewBtn, width: 'auto', padding: '0 12px', fontSize: 11 }} title="Download image">Download</button>
              <button type="button" onClick={() => setLightboxOpen(false)} style={previewBtn} title="Close preview" aria-label="Close preview">×</button>
            </div>
          </div>
          <div style={{ display: 'flex', flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center', overflow: 'auto', paddingTop: 16 }}>
            <img src={generatedImage} alt="Full-size generated image" style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain', transform: `scale(${imageZoom})`, transition: 'transform 180ms ease' }} />
          </div>
        </div>
      )}
    </div>
  )
}

const previewBtn = {
  display: 'grid',
  placeItems: 'center',
  width: 34,
  height: 34,
  border: '1px solid rgba(255,255,255,0.16)',
  borderRadius: 8,
  background: 'transparent',
  color: '#eef4ff',
  cursor: 'pointer',
}
