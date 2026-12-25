import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import ReactDOM from 'react-dom';
import './PdfPreviewModal.css';
import {
  DEFAULT_PDF_SETTINGS,
  PDF_STYLE_PRESETS,
  FONT_OPTIONS,
  loadPdfSettings,
  savePdfSettings,
  applyPreset,
} from '../utils/pdfSettingsDefaults';
import { COVER_TEMPLATES, PAGE_NUMBER_POSITIONS } from '../utils/exportTemplates.js';

const COVER_ACCENTS = ['#8b5cf6','#6366f1','#3b82f6','#06b6d4','#14b8a6','#16a34a','#eab308','#c9a227','#f97316','#dc2626','#ec4899','#111827'];

const PAGE_SIZE_OPTIONS = [
  { value: 'a4', label: 'A4' },
  { value: 'a3', label: 'A3' },
  { value: 'letter', label: 'Letter' },
  { value: 'legal', label: 'Legal' },
];

export default function PdfPreviewModal({
  isOpen,
  onClose,
  activeNote,
  onExport,
  buildPdfDocumentHtml,
}) {
  const [settings, setSettings] = useState(DEFAULT_PDF_SETTINGS);
  const [draftNote, setDraftNote] = useState(null);
  const [selectedImageId, setSelectedImageId] = useState(null);
  const [dragImageId, setDragImageId] = useState(null);
  const [zoom, setZoom] = useState(100);
  const [expanded, setExpanded] = useState({
    presets: true,
    cover: true,
    numbers: true,
    page: false,
    typography: false,
    images: false,
  });

  const [previewHtml, setPreviewHtml] = useState('');
  const containerRef = useRef(null);

  const refreshPreview = useCallback(
    (note, nextSettings) => {
      if (!note) return;
      try {
        setPreviewHtml(buildPdfDocumentHtml(note, { ...nextSettings, __preview: true }));
      } catch (error) {
        console.error('Preview generation error:', error);
      }
    },
    [buildPdfDocumentHtml]
  );

  useEffect(() => {
    if (!isOpen || !activeNote) return;
    const stored = loadPdfSettings();
    
    // Process HTML to extract inline images
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = activeNote.html || '';
    const imgTags = tempDiv.querySelectorAll('img');
    const inlineImages = [];
    
    imgTags.forEach((img, idx) => {
      const id = img.id || `inline_img_${Date.now()}_${idx}`;
      img.id = id;
      inlineImages.push({
        id,
        src: img.src,
        isInline: true,
        width: 320, // default editable width
      });
    });

    const clonedNote = {
      ...activeNote,
      html: tempDiv.innerHTML,
      images: [
        ...(activeNote.images || []).filter(img => !img.isInline),
        ...inlineImages
      ].map((img) => ({ ...img })),
    };
    
    setSettings(stored);
    setDraftNote(clonedNote);
    setSelectedImageId(clonedNote.images?.[0]?.id || null);
    setZoom(100);
    if (containerRef.current) containerRef.current.focus();
  }, [isOpen, activeNote]);

  useEffect(() => {
    if (!isOpen) return;
    refreshPreview(draftNote || activeNote, settings);
  }, [isOpen, draftNote, activeNote, settings, refreshPreview]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const updateSettings = useCallback(
    (patch) => {
      setSettings((prev) => {
        const next = {
          ...prev,
          ...patch,
          customMargins: {
            ...(prev.customMargins || DEFAULT_PDF_SETTINGS.customMargins),
            ...(patch.customMargins || {}),
          },
        };
        savePdfSettings(next);
        return next;
      });
    },
    []
  );

  const applyTemplate = useCallback(
    (key) => {
      setSettings((prev) => {
        const next = applyPreset(prev, key);
        savePdfSettings(next);
        return next;
      });
    },
    []
  );

  const images = draftNote?.images || [];
  const selectedImage = images.find((img) => img.id === selectedImageId) || null;

  const updateImage = useCallback((imageId, patch) => {
    setDraftNote((prev) => {
      if (!prev) return prev;
      const nextImages = (prev.images || []).map((img) =>
        img.id === imageId ? { ...img, ...patch } : img
      );
      return { ...prev, images: nextImages };
    });
  }, []);

  const reorderImages = useCallback((sourceId, targetId) => {
    setDraftNote((prev) => {
      if (!prev) return prev;
      const list = [...(prev.images || [])];
      const from = list.findIndex((i) => i.id === sourceId);
      const to = list.findIndex((i) => i.id === targetId);
      if (from === -1 || to === -1 || from === to) return prev;
      const [moved] = list.splice(from, 1);
      list.splice(to, 0, moved);
      const normalized = list.map((img, idx) => ({ ...img, y: idx * 40 }));
      return { ...prev, images: normalized };
    });
  }, []);

  const onExportClick = useCallback(async () => {
    const noteForExport = draftNote || activeNote;
    if (!noteForExport) return;
    try {
      await onExport(noteForExport, settings);
      onClose();
    } catch (error) {
      console.error('Export error:', error);
    }
  }, [draftNote, activeNote, onClose, onExport, settings]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        onExportClick();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose, onExportClick]);

  const previewScale = zoom / 100;

  const activeTemplate = useMemo(() => {
    return Object.entries(PDF_STYLE_PRESETS).find(([, p]) => p.name === settings.presetName)?.[0] || null;
  }, [settings.presetName]);

  if (!isOpen) return null;

  return ReactDOM.createPortal(
    <div
      className="pdf-preview-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="pdf-preview-modal-container"
        ref={containerRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
      >
        <div className="pdf-preview-top-bar">
          <div className="pdf-preview-logo">Stride PDF Studio</div>
          <div className="pdf-preview-title">{activeNote?.title || 'Untitled'}</div>
          <button className="pdf-preview-close-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="pdf-preview-content">
          <aside className="pdf-preview-left-panel">
            <div className="pdf-preview-panel-title">Pages</div>
            <div className="pdf-preview-thumbnails-container">
              <div className="pdf-preview-thumbnail active">
                <iframe
                  title="PDF thumbnail"
                  className="pdf-preview-thumbnail-frame"
                  srcDoc={previewHtml}
                />
              </div>
            </div>
          </aside>

          <section className="pdf-preview-center-panel">
            <div className="pdf-preview-toolbar">
              <div className="pdf-preview-zoom-controls">
                <button className="pdf-preview-zoom-btn" onClick={() => setZoom((z) => Math.max(60, z - 10))}>−</button>
                <button className="pdf-preview-zoom-btn active">{zoom}%</button>
                <button className="pdf-preview-zoom-btn" onClick={() => setZoom((z) => Math.min(200, z + 10))}>+</button>
              </div>
              <div className="pdf-preview-page-counter">Scrollable Preview</div>
            </div>

            <div className="pdf-preview-scroll-container">
              <div
                className="pdf-preview-page"
                style={{
                  width: `${210 * previewScale}mm`,
                  minHeight: `${297 * previewScale}mm`,
                  padding: `${20 * previewScale}px`,
                }}
              >
                <iframe
                  title="PDF full preview"
                  className="pdf-preview-page-frame"
                  srcDoc={previewHtml}
                />
              </div>
            </div>
          </section>

          <aside className="pdf-preview-right-panel">
            <div className="pdf-preview-settings-container">
              <div className="pdf-preview-section">
              <button className="pdf-preview-section-header" onClick={() => setExpanded((p) => ({ ...p, presets: !p.presets }))}>
                <span>Professional Templates</span>
                <span className="pdf-preview-section-toggle">{expanded.presets ? '▲' : '▼'}</span>
              </button>
              {expanded.presets && (
                <div className="pdf-preview-section-content">
                  <div className="pdf-preview-template-grid">
                    {Object.entries(PDF_STYLE_PRESETS).map(([key, preset]) => (
                      <button
                        key={key}
                        className={`pdf-preview-template-card ${activeTemplate === key ? 'active' : ''}`}
                        onClick={() => applyTemplate(key)}
                      >
                        <span className="pdf-preview-template-name">{preset.name}</span>
                        <span className="pdf-preview-template-desc">{preset.description}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pdf-preview-section">
              <button className="pdf-preview-section-header" onClick={() => setExpanded((p) => ({ ...p, cover: !p.cover }))}>
                <span>Cover Page</span>
                <span className="pdf-preview-section-toggle">{expanded.cover ? '▲' : '▼'}</span>
              </button>
              {expanded.cover && (
                <div className="pdf-preview-section-content">
                  <label className="pdf-preview-check">
                    <input type="checkbox" checked={settings.coverEnabled !== false}
                      onChange={(e) => updateSettings({ coverEnabled: e.target.checked })} />
                    <span>Add a cover page</span>
                  </label>
                  {settings.coverEnabled !== false && (<>
                    <div className="pdf-preview-cover-grid">
                      {COVER_TEMPLATES.map((tpl) => (
                        <button key={tpl.id} title={`${tpl.name} — ${tpl.desc}`}
                          className={`pdf-preview-cover-card ${settings.coverTemplate === tpl.id ? 'active' : ''}`}
                          onClick={() => updateSettings({ coverTemplate: tpl.id, coverAccent: tpl.accent })}>
                          <span className="pdf-preview-cover-swatch" style={{ background: tpl.swatch }}>
                            <span className="pdf-preview-cover-swatch-rule" style={{ background: tpl.accent }} />
                            <span className="pdf-preview-cover-swatch-title" style={{ color: tpl.dark ? '#f8fafc' : '#0f172a' }}>Aa</span>
                          </span>
                          <span className="pdf-preview-cover-name">{tpl.name}</span>
                        </button>
                      ))}
                    </div>
                    <label className="pdf-preview-label">Cover title (empty = note title)</label>
                    <input className="pdf-preview-input" type="text" dir="auto" value={settings.coverTitle || ''}
                      placeholder={activeNote?.title || ''} onChange={(e) => updateSettings({ coverTitle: e.target.value })} />
                    <label className="pdf-preview-label">Subtitle</label>
                    <input className="pdf-preview-input" type="text" dir="auto" value={settings.coverSubtitle || ''}
                      placeholder="A short line under the title" onChange={(e) => updateSettings({ coverSubtitle: e.target.value })} />
                    <label className="pdf-preview-label">Author / name</label>
                    <input className="pdf-preview-input" type="text" dir="auto" value={settings.coverAuthor || ''}
                      placeholder="Your name" onChange={(e) => updateSettings({ coverAuthor: e.target.value })} />
                    <label className="pdf-preview-label">Date text (empty = note date)</label>
                    <input className="pdf-preview-input" type="text" dir="auto" value={settings.coverDateText || ''}
                      onChange={(e) => updateSettings({ coverDateText: e.target.value })} />
                    <label className="pdf-preview-label">Accent color</label>
                    <div className="pdf-preview-accent-row">
                      {COVER_ACCENTS.map((c) => (
                        <button key={c} title={c} className={`pdf-preview-accent-dot ${settings.coverAccent === c ? 'active' : ''}`}
                          style={{ background: c }} onClick={() => updateSettings({ coverAccent: c })} />
                      ))}
                      <input className="pdf-preview-accent-picker" type="color" value={settings.coverAccent || '#8b5cf6'}
                        onChange={(e) => updateSettings({ coverAccent: e.target.value })} />
                    </div>
                    <label className="pdf-preview-label">Alignment</label>
                    <div className="pdf-preview-toggle-group">
                      {[['', 'Template'], ['center', 'Center'], ['start', 'Start'], ['end', 'End']].map(([v, label]) => (
                        <button key={label} className={`pdf-preview-toggle-btn ${(settings.coverAlign || '') === v ? 'active' : ''}`}
                          onClick={() => updateSettings({ coverAlign: v })}>{label}</button>
                      ))}
                    </div>
                    <label className="pdf-preview-label">Title size ({settings.coverTitleScale || 100}%)</label>
                    <input className="pdf-preview-slider" type="range" min="60" max="150" step="5"
                      value={settings.coverTitleScale || 100} onChange={(e) => updateSettings({ coverTitleScale: Number(e.target.value) })} />
                    {[['showCoverSubtitle', 'Show subtitle'], ['showCoverAuthor', 'Show author'],
                      ['showCoverDate', 'Show date'], ['showTitleAfterCover', 'Repeat title after cover']].map(([key, label]) => (
                      <label key={key} className="pdf-preview-check">
                        <input type="checkbox" checked={settings[key] !== false && settings[key] !== undefined ? !!settings[key] : key !== 'showTitleAfterCover'}
                          onChange={(e) => updateSettings({ [key]: e.target.checked })} />
                        <span>{label}</span>
                      </label>
                    ))}
                  </>)}
                </div>
              )}
            </div>

            <div className="pdf-preview-section">
              <button className="pdf-preview-section-header" onClick={() => setExpanded((p) => ({ ...p, numbers: !p.numbers }))}>
                <span>Page Numbers, Header & Footer</span>
                <span className="pdf-preview-section-toggle">{expanded.numbers ? '▲' : '▼'}</span>
              </button>
              {expanded.numbers && (
                <div className="pdf-preview-section-content">
                  <label className="pdf-preview-check">
                    <input type="checkbox" checked={settings.showPageNumbers !== false}
                      onChange={(e) => updateSettings({ showPageNumbers: e.target.checked })} />
                    <span>Show page numbers</span>
                  </label>
                  {settings.showPageNumbers !== false && (<>
                    <label className="pdf-preview-label">Position</label>
                    <div className="pdf-preview-pn-grid" role="radiogroup" aria-label="Page number position">
                      {PAGE_NUMBER_POSITIONS.map((pos) => (
                        <button key={pos} role="radio" aria-checked={settings.pageNumberPosition === pos} title={pos.replace('-', ' ')}
                          className={`pdf-preview-pn-cell ${settings.pageNumberPosition === pos ? 'active' : ''}`}
                          onClick={() => updateSettings({ pageNumberPosition: pos })}>
                          <span className={`pdf-preview-pn-dot pn-${pos}`}>1</span>
                        </button>
                      ))}
                    </div>
                    <label className="pdf-preview-label">Format</label>
                    <select className="pdf-preview-select" value={settings.pageNumberFormat || 'page-full'}
                      onChange={(e) => updateSettings({ pageNumberFormat: e.target.value })}>
                      <option value="number">1</option>
                      <option value="page">Page 1</option>
                      <option value="page-count">1 / 3</option>
                      <option value="page-full">Page 1 of 3</option>
                    </select>
                  </>)}
                  <label className="pdf-preview-label">Header text</label>
                  <input className="pdf-preview-input" type="text" dir="auto" value={settings.headerText || ''}
                    placeholder="Shown at the top of every page" onChange={(e) => updateSettings({ headerText: e.target.value })} />
                  <label className="pdf-preview-label">Footer text</label>
                  <input className="pdf-preview-input" type="text" dir="auto" value={settings.footerText || ''}
                    placeholder="Shown at the bottom of every page" onChange={(e) => updateSettings({ footerText: e.target.value })} />
                </div>
              )}
            </div>

            <div className="pdf-preview-section">
              <button className="pdf-preview-section-header" onClick={() => setExpanded((p) => ({ ...p, page: !p.page }))}>
                <span>Page Settings</span>
                <span className="pdf-preview-section-toggle">{expanded.page ? '▲' : '▼'}</span>
              </button>
              {expanded.page && (
                <div className="pdf-preview-section-content">
                  <label className="pdf-preview-label">Page Size</label>
                  <select className="pdf-preview-select" value={settings.pageSize} onChange={(e) => updateSettings({ pageSize: e.target.value })}>
                    {PAGE_SIZE_OPTIONS.map((item) => (
                      <option key={item.value} value={item.value}>{item.label}</option>
                    ))}
                  </select>

                  <label className="pdf-preview-label">Orientation</label>
                  <div className="pdf-preview-toggle-group">
                    <button className={`pdf-preview-toggle-btn ${settings.orientation === 'portrait' ? 'active' : ''}`} onClick={() => updateSettings({ orientation: 'portrait' })}>Portrait</button>
                    <button className={`pdf-preview-toggle-btn ${settings.orientation === 'landscape' ? 'active' : ''}`} onClick={() => updateSettings({ orientation: 'landscape' })}>Landscape</button>
                  </div>

                  <label className="pdf-preview-label">Background</label>
                  <input className="pdf-preview-input" type="color" value={settings.backgroundColor} onChange={(e) => updateSettings({ backgroundColor: e.target.value })} />

                  <label className="pdf-preview-label">Margins</label>
                  <select className="pdf-preview-select" value={settings.margins || 'normal'} onChange={(e) => updateSettings({ margins: e.target.value })}>
                    <option value="narrow">Narrow</option>
                    <option value="normal">Normal</option>
                    <option value="wide">Wide</option>
                  </select>
                </div>
              )}
            </div>

            <div className="pdf-preview-section">
              <button className="pdf-preview-section-header" onClick={() => setExpanded((p) => ({ ...p, typography: !p.typography }))}>
                <span>Typography</span>
                <span className="pdf-preview-section-toggle">{expanded.typography ? '▲' : '▼'}</span>
              </button>
              {expanded.typography && (
                <div className="pdf-preview-section-content">
                  <label className="pdf-preview-label">Font Family</label>
                  <select className="pdf-preview-select" value={settings.fontFamily} onChange={(e) => updateSettings({ fontFamily: e.target.value })}>
                    {FONT_OPTIONS.map((font) => (
                      <option key={font} value={font}>{font}</option>
                    ))}
                  </select>

                  <label className="pdf-preview-label">Text Color</label>
                  <input className="pdf-preview-input" type="color" value={settings.textColor} onChange={(e) => updateSettings({ textColor: e.target.value })} />

                  <label className="pdf-preview-label">Font Size ({settings.fontSize}pt)</label>
                  <input className="pdf-preview-slider" type="range" min="8" max="28" value={settings.fontSize} onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })} />

                  <label className="pdf-preview-label">Line Height ({settings.lineHeight})</label>
                  <input className="pdf-preview-slider" type="range" min="1.2" max="2.4" step="0.1" value={settings.lineHeight} onChange={(e) => updateSettings({ lineHeight: Number(e.target.value) })} />
                </div>
              )}
            </div>

            <div className="pdf-preview-section">
              <button className="pdf-preview-section-header" onClick={() => setExpanded((p) => ({ ...p, images: !p.images }))}>
                <span>Images & Layout</span>
                <span className="pdf-preview-section-toggle">{expanded.images ? '▲' : '▼'}</span>
              </button>
              {expanded.images && (
                <div className="pdf-preview-section-content">
                  <div className="pdf-preview-image-hint">Drag images to reorder them in export output.</div>
                  <div className="pdf-preview-image-list">
                    {images.length === 0 && (
                      <div className="pdf-preview-empty-images">No images found in this note.</div>
                    )}
                    {images.map((img, idx) => (
                      <button
                        key={img.id}
                        className={`pdf-preview-image-item ${selectedImageId === img.id ? 'active' : ''}`}
                        draggable={!img.isInline}
                        onClick={() => setSelectedImageId(img.id)}
                        onDragStart={(e) => {
                          if (img.isInline) { e.preventDefault(); return; }
                          setDragImageId(img.id);
                        }}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (!dragImageId || img.isInline) return;
                          reorderImages(dragImageId, img.id);
                          setDragImageId(null);
                        }}
                      >
                        <span className="pdf-preview-image-index">#{idx + 1}</span>
                        <span className="pdf-preview-image-name">Image {idx + 1} {img.isInline ? '(Inline)' : ''}</span>
                      </button>
                    ))}
                  </div>

                  <label className="pdf-preview-label">Image Size ({settings.imageSize || settings.maxImageWidth || 100}%)</label>
                  <input
                    className="pdf-preview-slider"
                    type="range"
                    min="35"
                    max="130"
                    value={settings.imageSize || settings.maxImageWidth || 100}
                    onChange={(e) => {
                      const value = Number(e.target.value);
                      updateSettings({ imageSize: value, maxImageWidth: value });
                    }}
                  />

                  <label className="pdf-preview-label">Image Position</label>
                  <select className="pdf-preview-select" value={settings.imagePosition || 'inline'} onChange={(e) => updateSettings({ imagePosition: e.target.value })}>
                    <option value="inline">Inline</option>
                    <option value="top">Top</option>
                    <option value="bottom">Bottom</option>
                  </select>

                  <label className="pdf-preview-label">Image Alignment</label>
                  <select className="pdf-preview-select" value={settings.imageAlignment || 'center'} onChange={(e) => updateSettings({ imageAlignment: e.target.value })}>
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>

                      {selectedImage && (
                    <>
                      <label className="pdf-preview-label">Selected Image Width ({Math.round(selectedImage.width || 320)}px)</label>
                      <input
                        className="pdf-preview-slider"
                        type="range"
                        min="80"
                        max="1000"
                        value={Math.round(selectedImage.width || 320)}
                        onChange={(e) => updateImage(selectedImage.id, { width: Number(e.target.value) })}
                      />

                      {!selectedImage.isInline && (
                        <>
                          <label className="pdf-preview-label">Vertical Position ({Math.round(selectedImage.y || 0)}px)</label>
                          <input
                            className="pdf-preview-slider"
                            type="range"
                            min="0"
                            max="2400"
                            value={Math.round(selectedImage.y || 0)}
                            onChange={(e) => updateImage(selectedImage.id, { y: Number(e.target.value) })}
                          />
                        </>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
            </div>

            <div className="pdf-preview-bottom">
              <button className="pdf-preview-export-btn primary" onClick={onExportClick}>Export PDF</button>
              <button className="pdf-preview-export-btn secondary" onClick={onClose}>Close</button>
            </div>
          </aside>
        </div>
      </div>
    </div>,
    document.body
  );
}
