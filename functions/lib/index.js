"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.reprocessDocument = exports.cleanupTempFiles = exports.processDocument = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const vision_1 = require("@google-cloud/vision");
const mammoth = __importStar(require("mammoth"));
// Use require for CommonJS modules
const pdfParse = require('pdf-parse');
// Initialize Firebase Admin
admin.initializeApp();
const db = admin.firestore();
const storage = admin.storage();
const visionClient = new vision_1.ImageAnnotatorClient();
/**
 * Cloud Function triggered when a document is uploaded to Storage
 * Automatically processes the document for machine-readability
 */
exports.processDocument = functions.storage
    .object()
    .onFinalize(async (object) => {
    const filePath = object.name;
    const contentType = object.contentType;
    // Only process files in the documents folder
    if (!filePath || !filePath.startsWith('documents/')) {
        console.log('Skipping non-document file:', filePath);
        return null;
    }
    try {
        // Extract metadata from path: documents/{userId}/{timestamp}/{fileName}
        const pathParts = filePath.split('/');
        if (pathParts.length < 4) {
            console.error('Invalid file path structure:', filePath);
            return null;
        }
        const userId = pathParts[1];
        const timestamp = pathParts[2];
        const fileName = pathParts[3];
        console.log(`Processing document: ${fileName} for user: ${userId}`);
        // Find the document record in Firestore
        const documentsSnapshot = await db
            .collection('documents')
            .where('userId', '==', userId)
            .where('storagePath', '==', filePath)
            .limit(1)
            .get();
        if (documentsSnapshot.empty) {
            console.error('Document record not found in Firestore:', filePath);
            return null;
        }
        const documentRef = documentsSnapshot.docs[0].ref;
        const documentId = documentsSnapshot.docs[0].id;
        // Update status to processing
        await documentRef.update({
            status: 'processing',
            updatedAt: new Date().toISOString()
        });
        // Download the file from Storage
        const bucket = storage.bucket(object.bucket);
        const file = bucket.file(filePath);
        const [fileBuffer] = await file.download();
        let extractedText = '';
        let isMachineReadable = false;
        let confidence = 0;
        let detectedLanguage = 'en';
        let processingMethod = '';
        // Process based on content type
        if (contentType === 'application/pdf') {
            const result = await processPDF(fileBuffer);
            extractedText = result.text;
            isMachineReadable = result.isMachineReadable;
            processingMethod = result.method;
            confidence = result.confidence;
            // If PDF is not machine-readable, apply OCR
            if (!isMachineReadable) {
                console.log('PDF is not machine-readable, applying OCR...');
                const ocrResult = await applyOCR(fileBuffer, contentType);
                extractedText = ocrResult.text;
                confidence = ocrResult.confidence;
                detectedLanguage = ocrResult.language;
                processingMethod = 'ocr';
            }
        }
        else if (contentType === 'application/msword' ||
            contentType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
            const result = await processWord(fileBuffer);
            extractedText = result.text;
            isMachineReadable = true;
            processingMethod = 'text-extraction';
            confidence = 1.0;
        }
        else if (contentType?.startsWith('image/')) {
            const result = await applyOCR(fileBuffer, contentType);
            extractedText = result.text;
            isMachineReadable = false; // Images always need OCR
            confidence = result.confidence;
            detectedLanguage = result.language;
            processingMethod = 'ocr';
        }
        else {
            throw new Error(`Unsupported content type: ${contentType}`);
        }
        // Generate structured JSON output
        const structuredData = {
            fileName: fileName,
            contentType: contentType,
            processingMethod: processingMethod,
            extractedText: extractedText,
            wordCount: extractedText.split(/\s+/).length,
            characterCount: extractedText.length,
            detectedLanguage: detectedLanguage,
            confidence: confidence,
            timestamp: new Date().toISOString()
        };
        // Store extracted text in Firestore
        await db.collection('extracted_text').add({
            documentId: documentId,
            userId: userId,
            text: extractedText,
            structuredData: structuredData,
            metadata: {
                language: detectedLanguage,
                confidence: confidence,
                processingMethod: processingMethod,
                isMachineReadable: isMachineReadable
            },
            createdAt: new Date().toISOString()
        });
        // Store processed output in Storage
        const processedFileName = `processed_${timestamp}_${fileName}.json`;
        const processedPath = `processed/${userId}/${timestamp}/${processedFileName}`;
        const processedFile = bucket.file(processedPath);
        await processedFile.save(JSON.stringify(structuredData, null, 2), {
            contentType: 'application/json',
            metadata: {
                originalFile: filePath
            }
        });
        // Update document status
        await documentRef.update({
            status: 'completed',
            isMachineReadable: isMachineReadable,
            processedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            processing: {
                method: processingMethod,
                confidence: confidence,
                language: detectedLanguage,
                processedPath: processedPath
            }
        });
        // Create audit log
        await db.collection('audit_logs').add({
            userId: userId,
            action: 'document_processed',
            documentId: documentId,
            metadata: {
                fileName: fileName,
                processingMethod: processingMethod,
                success: true
            },
            timestamp: new Date().toISOString()
        });
        console.log(`Successfully processed document: ${fileName}`);
        return null;
    }
    catch (error) {
        console.error('Error processing document:', error);
        // Update document status to failed
        try {
            const documentsSnapshot = await db
                .collection('documents')
                .where('storagePath', '==', filePath)
                .limit(1)
                .get();
            if (!documentsSnapshot.empty) {
                await documentsSnapshot.docs[0].ref.update({
                    status: 'failed',
                    error: error instanceof Error ? error.message : 'Unknown error',
                    updatedAt: new Date().toISOString()
                });
            }
        }
        catch (updateError) {
            console.error('Error updating document status:', updateError);
        }
        return null;
    }
});
/**
 * Process PDF file to extract text
 */
async function processPDF(buffer) {
    try {
        const data = await pdfParse(buffer);
        const text = data.text.trim();
        // Check if PDF has extractable text
        if (text.length > 50) {
            return {
                text: text,
                isMachineReadable: true,
                method: 'text-extraction',
                confidence: 1.0
            };
        }
        else {
            // PDF is likely scanned/image-based
            return {
                text: '',
                isMachineReadable: false,
                method: 'none',
                confidence: 0
            };
        }
    }
    catch (error) {
        console.error('PDF parsing error:', error);
        return {
            text: '',
            isMachineReadable: false,
            method: 'none',
            confidence: 0
        };
    }
}
/**
 * Process Word document to extract text
 */
async function processWord(buffer) {
    try {
        const result = await mammoth.extractRawText({ buffer: buffer });
        return { text: result.value };
    }
    catch (error) {
        console.error('Word document parsing error:', error);
        throw new Error('Failed to extract text from Word document');
    }
}
/**
 * Apply OCR using Google Vision API
 */
async function applyOCR(buffer, contentType) {
    try {
        const [result] = await visionClient.documentTextDetection({
            image: { content: buffer }
        });
        const fullTextAnnotation = result.fullTextAnnotation;
        if (!fullTextAnnotation || !fullTextAnnotation.text) {
            return {
                text: '',
                confidence: 0,
                language: 'unknown'
            };
        }
        // Calculate average confidence
        let totalConfidence = 0;
        let pageCount = 0;
        if (fullTextAnnotation.pages) {
            fullTextAnnotation.pages.forEach((page) => {
                if (page.confidence) {
                    totalConfidence += page.confidence;
                    pageCount++;
                }
            });
        }
        const averageConfidence = pageCount > 0 ? totalConfidence / pageCount : 0.5;
        // Detect language (use first detected language)
        const detectedLanguages = result.textAnnotations?.[0]?.locale || 'en';
        return {
            text: fullTextAnnotation.text,
            confidence: averageConfidence,
            language: detectedLanguages
        };
    }
    catch (error) {
        console.error('OCR error:', error);
        throw new Error('Failed to perform OCR on document');
    }
}
/**
 * Scheduled function to clean up old temporary files
 * Runs daily at midnight
 */
exports.cleanupTempFiles = functions.pubsub
    .schedule('0 0 * * *')
    .timeZone('UTC')
    .onRun(async (context) => {
    console.log('Running cleanup of temporary files...');
    try {
        const bucket = storage.bucket();
        const [files] = await bucket.getFiles({ prefix: 'temp/' });
        const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
        let deletedCount = 0;
        for (const file of files) {
            const [metadata] = await file.getMetadata();
            const createdTime = new Date(metadata.timeCreated).getTime();
            if (createdTime < oneDayAgo) {
                await file.delete();
                deletedCount++;
            }
        }
        console.log(`Cleanup complete. Deleted ${deletedCount} temporary files.`);
        return null;
    }
    catch (error) {
        console.error('Cleanup error:', error);
        return null;
    }
});
/**
 * HTTP function to manually trigger document reprocessing
 */
exports.reprocessDocument = functions.https.onCall(async (data, context) => {
    // Check authentication
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated to reprocess documents');
    }
    const { documentId } = data;
    if (!documentId) {
        throw new functions.https.HttpsError('invalid-argument', 'Document ID is required');
    }
    try {
        // Get document
        const docRef = db.collection('documents').doc(documentId);
        const doc = await docRef.get();
        if (!doc.exists) {
            throw new functions.https.HttpsError('not-found', 'Document not found');
        }
        const docData = doc.data();
        // Check ownership
        if (docData?.userId !== context.auth.uid) {
            throw new functions.https.HttpsError('permission-denied', 'You do not have permission to reprocess this document');
        }
        // Reset status to trigger reprocessing
        await docRef.update({
            status: 'pending',
            updatedAt: new Date().toISOString()
        });
        return { success: true, message: 'Document queued for reprocessing' };
    }
    catch (error) {
        console.error('Reprocess error:', error);
        throw new functions.https.HttpsError('internal', 'Failed to reprocess document');
    }
});
//# sourceMappingURL=index.js.map