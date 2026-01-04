import React, { useState, useRef } from 'react';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { collection, addDoc } from 'firebase/firestore';
import { storage, db } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import { Upload, File, CheckCircle, XCircle, Loader } from 'lucide-react';

const DocumentUpload = ({ onUploadComplete }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileInputRef = useRef();
  const { currentUser } = useAuth();

  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
    'image/tiff'
  ];

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    setError('');
    setSuccess('');

    if (!file) return;

    // Validate file type
    if (!allowedTypes.includes(file.type)) {
      setError('Invalid file type. Please upload PDF, DOC, DOCX, or image files.');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('File size exceeds 10MB limit.');
      return;
    }

    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile || !currentUser) return;

    try {
      setUploading(true);
      setError('');
      setSuccess('');

      // Create a unique filename
      const timestamp = Date.now();
      const fileName = `${timestamp}_${selectedFile.name}`;
      const storageRef = ref(storage, `documents/${currentUser.uid}/${timestamp}/${fileName}`);

      // Upload file with progress tracking
      const uploadTask = uploadBytesResumable(storageRef, selectedFile);

      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress(Math.round(progress));
        },
        (error) => {
          setError('Upload failed: ' + error.message);
          setUploading(false);
        },
        async () => {
          // Upload completed successfully
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);

          // Create document record in Firestore
          const docData = {
            userId: currentUser.uid,
            fileName: selectedFile.name,
            originalFileName: selectedFile.name,
            fileType: selectedFile.type,
            fileSize: selectedFile.size,
            storagePath: storageRef.fullPath,
            downloadURL: downloadURL,
            status: 'pending', // pending, processing, completed, failed
            isMachineReadable: false, // Will be determined by Cloud Function
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            metadata: {
              uploadedFrom: 'web',
              contentType: selectedFile.type
            }
          };

          await addDoc(collection(db, 'documents'), docData);

          setSuccess('Document uploaded successfully! Processing will begin shortly.');
          setSelectedFile(null);
          setUploadProgress(0);
          setUploading(false);
          
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }

          if (onUploadComplete) {
            onUploadComplete();
          }
        }
      );
    } catch (err) {
      setError('Upload failed: ' + err.message);
      setUploading(false);
    }
  };

  return (
    <div className="upload-container">
      <div className="upload-card">
        <div className="upload-header">
          <Upload size={32} />
          <h2>Upload Document</h2>
          <p>Upload PDF, DOC, DOCX, or image files for automatic conversion</p>
        </div>

        <div className="upload-area">
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileSelect}
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.tiff"
            disabled={uploading}
            style={{ display: 'none' }}
            id="file-input"
          />
          <label htmlFor="file-input" className="upload-label">
            {selectedFile ? (
              <div className="file-selected">
                <File size={48} />
                <p className="file-name">{selectedFile.name}</p>
                <p className="file-size">{(selectedFile.size / 1024).toFixed(2)} KB</p>
              </div>
            ) : (
              <div className="file-placeholder">
                <Upload size={48} />
                <p>Click to select a file</p>
                <p className="file-types">PDF, DOC, DOCX, JPG, PNG, TIFF (max 10MB)</p>
              </div>
            )}
          </label>
        </div>

        {uploading && (
          <div className="progress-container">
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${uploadProgress}%` }}
              ></div>
            </div>
            <p className="progress-text">{uploadProgress}% uploaded</p>
          </div>
        )}

        {error && (
          <div className="message error-message">
            <XCircle size={20} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="message success-message">
            <CheckCircle size={20} />
            <span>{success}</span>
          </div>
        )}

        <div className="upload-actions">
          {selectedFile && !uploading && (
            <button onClick={handleUpload} className="btn btn-primary">
              Upload Document
            </button>
          )}
          {uploading && (
            <button className="btn btn-secondary" disabled>
              <Loader className="spinner" size={20} />
              Processing...
            </button>
          )}
        </div>

        <div className="upload-info">
          <h3>Important Information:</h3>
          <ul>
            <li>Documents are automatically scanned for machine-readability</li>
            <li>Non-machine-readable documents will be processed with OCR</li>
            <li>Processing typically takes 10-60 seconds depending on file size</li>
            <li>You'll receive a notification when processing is complete</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default DocumentUpload;
