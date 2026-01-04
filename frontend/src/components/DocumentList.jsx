import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { ref, deleteObject } from 'firebase/storage';
import { db, storage } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import { 
  FileText, 
  Download, 
  Trash2, 
  Search, 
  Filter,
  CheckCircle,
  XCircle,
  Clock,
  Loader
} from 'lucide-react';

const DocumentList = ({ refreshTrigger }) => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const { currentUser } = useAuth();

  useEffect(() => {
    if (!currentUser) return;

    const q = query(
      collection(db, 'documents'),
      where('userId', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = [];
      snapshot.forEach((doc) => {
        docs.push({ id: doc.id, ...doc.data() });
      });
      setDocuments(docs);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser, refreshTrigger]);

  const handleDelete = async (document) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;

    try {
      // Delete from Storage
      const storageRef = ref(storage, document.storagePath);
      await deleteObject(storageRef);

      // Delete from Firestore
      await deleteDoc(doc(db, 'documents', document.id));
    } catch (error) {
      console.error('Error deleting document:', error);
      alert('Failed to delete document: ' + error.message);
    }
  };

  const handleDownload = (document) => {
    window.open(document.downloadURL, '_blank');
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="status-icon success" size={20} />;
      case 'failed':
        return <XCircle className="status-icon error" size={20} />;
      case 'processing':
        return <Loader className="status-icon processing spinner" size={20} />;
      default:
        return <Clock className="status-icon pending" size={20} />;
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'failed':
        return 'Failed';
      case 'processing':
        return 'Processing';
      default:
        return 'Pending';
    }
  };

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.fileName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || doc.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="loading-container">
        <Loader className="spinner" size={48} />
        <p>Loading documents...</p>
      </div>
    );
  }

  return (
    <div className="document-list-container">
      <div className="list-header">
        <h2>My Documents</h2>
        
        <div className="list-controls">
          <div className="search-box">
            <Search size={20} />
            <input
              type="text"
              placeholder="Search documents..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="filter-box">
            <Filter size={20} />
            <select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>
      </div>

      {filteredDocuments.length === 0 ? (
        <div className="empty-state">
          <FileText size={64} />
          <h3>No documents found</h3>
          <p>
            {documents.length === 0 
              ? 'Upload your first document to get started' 
              : 'Try adjusting your search or filter criteria'}
          </p>
        </div>
      ) : (
        <div className="document-grid">
          {filteredDocuments.map((doc) => (
            <div key={doc.id} className="document-card">
              <div className="document-icon">
                <FileText size={32} />
              </div>

              <div className="document-info">
                <h3 className="document-name">{doc.fileName}</h3>
                <p className="document-date">
                  {new Date(doc.createdAt).toLocaleDateString()} at{' '}
                  {new Date(doc.createdAt).toLocaleTimeString()}
                </p>
                <p className="document-size">
                  {(doc.fileSize / 1024).toFixed(2)} KB
                </p>
              </div>

              <div className="document-status">
                {getStatusIcon(doc.status)}
                <span>{getStatusText(doc.status)}</span>
              </div>

              <div className="document-readable">
                {doc.isMachineReadable !== undefined && (
                  <span className={doc.isMachineReadable ? 'readable-yes' : 'readable-no'}>
                    {doc.isMachineReadable ? 'Machine-Readable' : 'Requires OCR'}
                  </span>
                )}
              </div>

              <div className="document-actions">
                <button
                  onClick={() => handleDownload(doc)}
                  className="btn-icon"
                  title="Download"
                  disabled={doc.status !== 'completed'}
                >
                  <Download size={20} />
                </button>
                <button
                  onClick={() => handleDelete(doc)}
                  className="btn-icon danger"
                  title="Delete"
                >
                  <Trash2 size={20} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DocumentList;
