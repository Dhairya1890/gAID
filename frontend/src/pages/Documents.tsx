import React, { useEffect, useState, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { apiClient } from '../api/client';


interface KBDocument {
  id: string;
  title: string;
  department: string;
  created_at: string;
  type: string;
  content: string;
  source?: string;
}

const FILE_TYPES = ['.pdf', '.docx', '.txt', '.csv', '.xlsx', '.xls', '.pptx', '.ppt'];

const getTypeIcon = (type: string) => {
  const t = (type || '').toLowerCase();
  if (t === 'pdf') return '';
  if (t === 'docx' || t === 'doc') return '';
  if (t === 'xlsx' || t === 'xls') return '';
  if (t === 'pptx' || t === 'ppt') return '';
  if (t === 'csv') return '';
  if (t === 'txt') return '️';
  return '';
};

const Documents: React.FC = () => {
  const [documents, setDocuments] = useState<KBDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // File upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadMeta, setUploadMeta] = useState({ title: '', type: '', department: 'General' });
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // View document state
  const [viewDoc, setViewDoc] = useState<KBDocument | null>(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => { fetchDocs(); }, []);

  const fetchDocs = async () => {
    setLoading(true);
    try {
      const data = await apiClient.getDocuments();
      setDocuments(data);
    } catch (err) {
      console.error('Failed to fetch documents', err);
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!FILE_TYPES.includes(`.${ext}`)) {
      setUploadError(`Unsupported file type .${ext}. Allowed: ${FILE_TYPES.join(', ')}`);
      return;
    }
    setUploadError('');
    setSelectedFile(file);
    setUploadMeta(prev => ({
      ...prev,
      title: file.name.replace(/\.[^/.]+$/, ''),
      type: ext.toUpperCase()
    }));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return setUploadError('Please select a file to upload');
    if (!uploadMeta.title.trim()) return setUploadError('Please enter a document title');

    setUploading(true);
    setUploadError('');
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('title', uploadMeta.title);
      formData.append('type', uploadMeta.type);
      formData.append('department', uploadMeta.department);

      const result = await apiClient.uploadDocumentFile(formData);
      setShowUploadModal(false);
      setSelectedFile(null);
      setUploadMeta({ title: '', type: '', department: 'General' });
      await fetchDocs();
    } catch (err: any) {
      setUploadError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleViewDoc = async (doc: KBDocument) => {
    setViewLoading(true);
    setIsEditing(false);
    try {
      const full = await apiClient.getDocumentById(doc.id);
      setViewDoc(full);
      setEditContent(full.content || '');
      setEditTitle(full.title || '');
    } catch {
      setViewDoc(doc); // fall back to card data
      setEditContent(doc.content || '');
      setEditTitle(doc.title || '');
    } finally {
      setViewLoading(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!viewDoc) return;
    setSavingEdit(true);
    try {
      await apiClient.updateDocument(viewDoc.id, {
        title: editTitle,
        content: editContent
      });
      // Update local view
      setViewDoc({ ...viewDoc, title: editTitle, content: editContent });
      setIsEditing(false);
      // Update main list
      setDocuments(docs => docs.map(d => d.id === viewDoc.id ? { ...d, title: editTitle, content: editContent } : d));
    } catch (err: any) {
      alert(err.message || 'Failed to save changes');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDownload = (id: string) => {
    window.open(apiClient.getDocumentDownloadUrl(id), '_blank');
  };

  const closeUploadModal = () => {
    setShowUploadModal(false);
    setSelectedFile(null);
    setUploadError('');
    setUploadMeta({ title: '', type: '', department: 'General' });
  };

  return (
    <div className="flex flex-col gap-xl max-w-6xl mx-auto pt-md">
      <div className="flex justify-between items-end border-b border-outline-variant pb-sm">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface mb-1">Knowledge Base</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">Central repository for institutional policies, references, and uploaded documents.</p>
        </div>
        <button className="bg-primary text-on-primary font-label-md text-label-md px-md py-xs rounded hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1 border-none shadow-sm" onClick={() => setShowUploadModal(true)}>
          <span className="material-symbols-outlined text-[18px]">upload</span> Upload Document
        </button>
      </div>

      {loading ? (
        <div className="p-xl text-center text-on-surface-variant font-body-md">Loading documents...</div>
      ) : documents.length === 0 ? (
        <div className="bg-surface-container-lowest border border-outline-variant rounded p-xl flex flex-col items-center justify-center gap-md shadow-sm">
          <span className="material-symbols-outlined text-[48px] text-outline">description</span>
          <p className="font-body-lg text-body-lg text-on-surface font-medium">No documents yet.</p>
          <p className="font-body-md text-body-md text-on-surface-variant mb-sm">Upload files to build your knowledge base for AI agents.</p>
          <button className="bg-primary text-on-primary font-label-md text-label-md px-lg py-sm rounded hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 border-none shadow-sm" onClick={() => setShowUploadModal(true)}>
            <span className="material-symbols-outlined text-[18px]">add</span> Upload First Document
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-md">
          {documents.map(doc => (
            <div key={doc.id} className="bg-surface-container-lowest border border-outline-variant rounded p-lg flex flex-col gap-sm shadow-sm hover:shadow-md transition-shadow group">
              <div className="flex justify-between items-start mb-xs">
                <span className="font-label-sm text-label-sm px-2 py-1 bg-surface-variant text-on-surface-variant rounded uppercase font-bold tracking-wider">{getTypeIcon(doc.type)} {doc.type}</span>
                <span className="font-label-sm text-label-sm text-on-surface-variant/70">{doc.created_at ? new Date(doc.created_at).toLocaleDateString() : ''}</span>
              </div>
              <h4 className="font-headline-sm text-headline-sm text-on-surface line-clamp-2">{doc.title}</h4>
              <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">domain</span> {doc.department}
              </p>
              <p className="font-body-md text-body-md text-on-surface-variant/80 mt-xs mb-auto line-clamp-3">{(doc.content || '').substring(0, 150)}{doc.content?.length > 150 ? '...' : ''}</p>
              
              <div className="mt-md flex items-center gap-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                <button className="flex-1 bg-transparent text-primary border border-outline-variant font-label-md text-label-md py-xs rounded hover:bg-primary/5 hover:border-primary transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1 cursor-pointer" onClick={() => handleViewDoc(doc)}>
                  {viewLoading ? 'Loading...' : 'View'}
                </button>
                <button className="flex-1 bg-transparent text-on-surface-variant border border-outline-variant font-label-md text-label-md py-xs rounded hover:bg-surface-variant transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1 cursor-pointer" onClick={() => handleDownload(doc.id)}>
                  Download
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Upload Modal ── */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-surface-dim/80 backdrop-blur-sm z-50 flex items-center justify-center p-lg overflow-y-auto" onClick={closeUploadModal}>
          <div className="bg-surface-container-lowest border border-outline-variant rounded p-md flex flex-col gap-sm shadow-sm hover:shadow-md transition-shadow" style={{ maxWidth: '620px', width: '100%' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header" style={{ marginBottom: '1.5rem' }}>
              <h3 className="font-headline-md text-headline-md text-on-surface mb-xs">Upload Document to Knowledge Base</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
                Supported: {FILE_TYPES.join(', ')}
              </p>
            </div>

            <form onSubmit={handleUploadSubmit} className="settings-form">
              {/* Drop zone */}
              <div
                className={`w-full border-2 border-dashed rounded-xl p-xl flex flex-col items-center justify-center text-center cursor-pointer transition-colors min-h-[200px] ${dragOver ? 'border-primary bg-primary/5' : 'border-outline-variant hover:border-primary hover:bg-surface-variant/20'} ${selectedFile ? 'bg-primary/5 border-primary/50' : 'bg-surface-container-low'}`}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  hidden
                  accept={FILE_TYPES.join(',')}
                  onChange={e => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                />
                {selectedFile ? (
                  <div className="flex flex-col items-center justify-center gap-3">
                    <span className="material-symbols-outlined text-[48px] text-primary">{getTypeIcon(uploadMeta.type)}</span>
                    <div className="text-center">
                      <strong className="font-headline-sm text-headline-sm text-on-surface block mb-1">{selectedFile.name}</strong>
                      <p className="font-label-sm text-label-sm text-on-surface-variant">
                        {(selectedFile.size / 1024).toFixed(1)} KB — click to change
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-3 opacity-80 group-hover:opacity-100">
                    <span className="material-symbols-outlined text-[48px] text-outline">cloud_upload</span>
                    <div>
                      <p className="font-body-lg text-body-lg text-on-surface mb-1"><span className="font-semibold text-primary">Click to browse</span> or drag & drop a file</p>
                      <p className="font-label-sm text-label-sm text-on-surface-variant">{FILE_TYPES.join(' • ')}</p>
                    </div>
                  </div>
                )}
              </div>

              {uploadError && (
                <p style={{ color: 'var(--color-danger)', fontSize: '0.875rem', marginTop: '0.5rem' }}>{uploadError}</p>
              )}

              <div className="form-group" style={{ marginTop: '1rem' }}>
                <label>Document Title</label>
                <input
                  type="text"
                  className="w-full bg-surface-container-low border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary"
                  value={uploadMeta.title}
                  onChange={e => setUploadMeta({ ...uploadMeta, title: e.target.value })}
                  placeholder="e.g. IT Procurement Policy 2025"
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem' }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Type</label>
                  <input
                    type="text"
                    className="w-full bg-surface-container-low border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary"
                    value={uploadMeta.type}
                    onChange={e => setUploadMeta({ ...uploadMeta, type: e.target.value })}
                    placeholder="e.g. Policy"
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Department</label>
                  <input
                    type="text"
                    className="w-full bg-surface-container-low border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary"
                    value={uploadMeta.department}
                    onChange={e => setUploadMeta({ ...uploadMeta, department: e.target.value })}
                    placeholder="e.g. Procurement"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '1.5rem' }}>
                <button type="button" className="bg-transparent text-on-surface-variant border border-outline-variant font-label-md text-label-md px-md py-xs rounded hover:bg-surface-variant hover:text-on-surface transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1" onClick={closeUploadModal} disabled={uploading}>Cancel</button>
                <button type="submit" className="bg-primary text-on-primary font-label-md text-label-md px-md py-xs rounded hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1 border-none" disabled={uploading || !selectedFile}>
                  {uploading ? '⏳ Parsing & Embedding...' : ' Upload & Process'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── View Document Modal ── */}
      {viewDoc && (
        <div className="fixed inset-0 bg-surface-dim/80 backdrop-blur-sm z-50 flex items-center justify-center p-lg overflow-y-auto" onClick={() => setViewDoc(null)}>
          <div className="bg-surface-container-lowest border border-outline-variant rounded p-md flex flex-col gap-sm shadow-sm hover:shadow-md transition-shadow" style={{ maxWidth: '800px', width: '100%', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header" style={{ marginBottom: '1rem', flexShrink: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1, paddingRight: '1rem' }}>
                  <span className="font-label-sm text-label-sm px-2 py-1 bg-surface-variant text-on-surface-variant rounded uppercase font-bold tracking-wider" style={{ marginBottom: '0.5rem', display: 'inline-block' }}>
                    {getTypeIcon(viewDoc.type)} {viewDoc.type}
                  </span>
                  
                  {isEditing ? (
                    <input 
                      type="text" 
                      className="w-full bg-surface-container-lowest border border-outline-variant rounded p-sm font-headline-sm text-on-surface mb-2 mt-1 focus:outline-none focus:border-primary"
                      value={editTitle}
                      onChange={e => setEditTitle(e.target.value)}
                    />
                  ) : (
                    <h3 style={{ margin: 0 }}>{viewDoc.title}</h3>
                  )}

                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                    {viewDoc.department} {viewDoc.source ? `· Source: ${viewDoc.source}` : ''} {viewDoc.created_at ? `· ${new Date(viewDoc.created_at).toLocaleString()}` : ''}
                  </p>
                </div>
                
                <div className="flex items-center gap-2 shrink-0">
                  {!isEditing && (
                    <>
                      <button className="bg-transparent text-primary border border-primary/30 font-label-md text-label-md px-md py-xs rounded hover:bg-primary/5 transition-colors cursor-pointer inline-flex items-center gap-1" onClick={() => setIsEditing(true)}>
                        <span className="material-symbols-outlined text-[16px]">edit</span> Edit
                      </button>
                      <button className="bg-transparent text-on-surface-variant border border-outline-variant font-label-md text-label-md px-md py-xs rounded hover:bg-surface-variant hover:text-on-surface transition-colors cursor-pointer inline-flex items-center gap-1" onClick={() => handleDownload(viewDoc.id)}>
                        <span className="material-symbols-outlined text-[16px]">download</span> Download
                      </button>
                    </>
                  )}
                  {isEditing && (
                    <button className="bg-primary text-on-primary border-none font-label-md text-label-md px-md py-xs rounded hover:bg-primary-container transition-colors cursor-pointer inline-flex items-center gap-1" onClick={handleSaveEdit} disabled={savingEdit}>
                      {savingEdit ? 'Saving...' : 'Save Changes'}
                    </button>
                  )}
                  <button className="bg-transparent text-on-surface-variant border border-outline-variant font-label-md text-label-md px-md py-xs rounded hover:bg-surface-variant hover:text-on-surface transition-colors cursor-pointer inline-flex items-center gap-1" onClick={() => setViewDoc(null)}>✕ Close</button>
                </div>
              </div>
            </div>
            
            <div className="flex-1 bg-surface-dim overflow-y-auto p-md rounded-b-lg flex flex-col">
              {isEditing ? (
                <textarea 
                  className="w-full h-full min-h-[400px] bg-surface-container-lowest border border-outline-variant rounded p-md font-mono text-body-md text-on-surface focus:outline-none focus:border-primary resize-none flex-1"
                  value={editContent}
                  onChange={e => setEditContent(e.target.value)}
                />
              ) : (
                <div className="bg-surface-container-lowest w-full shadow-sm border border-outline-variant p-md markdown-body flex-1 h-full">
                  {viewDoc.content ? <ReactMarkdown>{viewDoc.content}</ReactMarkdown> : 'No content available.'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Documents;
