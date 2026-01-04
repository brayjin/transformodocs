import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import DocumentUpload from '../components/DocumentUpload';
import DocumentList from '../components/DocumentList';
import { 
  LogOut, 
  Upload, 
  FileText, 
  User,
  Shield
} from 'lucide-react';

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState('documents');
  const [refreshKey, setRefreshKey] = useState(0);
  const { currentUser, userProfile, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Failed to logout:', error);
    }
  };

  const handleUploadComplete = () => {
    setRefreshKey(prev => prev + 1);
    setActiveTab('documents');
  };

  return (
    <div className="dashboard">
      <nav className="dashboard-nav">
        <div className="nav-brand">
          <FileText size={32} />
          <h1>TransformoDocs</h1>
        </div>

        <div className="nav-menu">
          <button
            className={`nav-item ${activeTab === 'documents' ? 'active' : ''}`}
            onClick={() => setActiveTab('documents')}
          >
            <FileText size={20} />
            <span>Documents</span>
          </button>

          <button
            className={`nav-item ${activeTab === 'upload' ? 'active' : ''}`}
            onClick={() => setActiveTab('upload')}
          >
            <Upload size={20} />
            <span>Upload</span>
          </button>
        </div>

        <div className="nav-user">
          <div className="user-info">
            <User size={20} />
            <div>
              <p className="user-name">{userProfile?.displayName || currentUser?.email}</p>
              {isAdmin && (
                <span className="user-badge">
                  <Shield size={14} />
                  Admin
                </span>
              )}
            </div>
          </div>
          <button onClick={handleLogout} className="btn-icon" title="Logout">
            <LogOut size={20} />
          </button>
        </div>
      </nav>

      <main className="dashboard-content">
        {activeTab === 'documents' && (
          <DocumentList refreshTrigger={refreshKey} />
        )}

        {activeTab === 'upload' && (
          <DocumentUpload onUploadComplete={handleUploadComplete} />
        )}
      </main>
    </div>
  );
};

export default Dashboard;
