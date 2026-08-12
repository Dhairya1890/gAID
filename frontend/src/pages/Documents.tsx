import React, { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import './Documents.css';

interface Document {
  id: string;
  title: string;
  department: string;
  dateAdded: string;
  type: string;
  snippet: string;
}

const Documents: React.FC = () => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const data = await apiClient.getDocuments();
        setDocuments(data);
      } catch (err) {
        console.error('Failed to fetch documents', err);
        // Fallback demo data
        setDocuments([
          { id: '1', title: 'IT Procurement Policy 2025', department: 'Procurement', dateAdded: '2025-01-15', type: 'Policy', snippet: 'Guidelines for procuring IT software and hardware...' },
          { id: '2', title: 'Vendor Assessment Guidelines', department: 'Procurement', dateAdded: '2025-02-01', type: 'Guidelines', snippet: 'Framework for evaluating new software vendors...' },
          { id: '3', title: 'Q1 Budget Allocations', department: 'Finance', dateAdded: '2025-03-10', type: 'Report', snippet: 'Departmental budget allocations for Q1 2025...' }
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchDocs();
  }, []);

  return (
    <div className="documents-page">
      <div className="page-header">
        <h2>Knowledge Base</h2>
        <button className="btn btn-primary">+ Upload Document</button>
      </div>

      {loading ? (
        <div className="loading-state">Loading documents...</div>
      ) : (
        <div className="documents-grid">
          {documents.map(doc => (
            <div key={doc.id} className="document-card card">
              <div className="doc-header">
                <span className="badge badge-info">{doc.type}</span>
                <span className="doc-date">{doc.dateAdded}</span>
              </div>
              <h4 className="doc-title">{doc.title}</h4>
              <p className="doc-dept">{doc.department}</p>
              <p className="doc-snippet">{doc.snippet}</p>
              <button className="btn btn-ghost doc-action">View Full Document</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Documents;
