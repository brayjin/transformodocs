# TransformoDocs - API Reference

Complete API documentation for the TransformoDocs backend.

## Base URL

- **Development**: `http://localhost:5000/api`
- **Production**: `https://your-backend-url.com/api`

## Authentication

All API endpoints (except `/health`) require authentication via Firebase ID token.

### Headers

```http
Authorization: Bearer <firebase-id-token>
Content-Type: application/json
```

### Getting ID Token (Frontend)

```javascript
import { auth } from './firebase';

const token = await auth.currentUser.getIdToken();

fetch('http://localhost:5000/api/documents', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});
```

## Endpoints

### Health Check

#### GET /health

Check if the API server is running.

**Authentication**: Not required

**Response**:
```json
{
  "status": "ok",
  "timestamp": "2024-01-04T10:30:00.000Z",
  "service": "TransformoDocs Backend"
}
```

---

## Documents API

### List Documents

#### GET /api/documents

Get all documents for the authenticated user.

**Query Parameters**:
- `status` (optional): Filter by status (`pending`, `processing`, `completed`, `failed`)
- `limit` (optional): Number of results (default: 50, max: 100)
- `offset` (optional): Pagination offset (default: 0)

**Example Request**:
```http
GET /api/documents?status=completed&limit=20
Authorization: Bearer <token>
```

**Response**:
```json
{
  "success": true,
  "count": 2,
  "documents": [
    {
      "id": "doc123",
      "userId": "user456",
      "fileName": "invoice.pdf",
      "fileType": "application/pdf",
      "fileSize": 245760,
      "status": "completed",
      "isMachineReadable": false,
      "createdAt": "2024-01-04T10:00:00.000Z",
      "updatedAt": "2024-01-04T10:01:30.000Z",
      "processedAt": "2024-01-04T10:01:30.000Z",
      "processing": {
        "method": "ocr",
        "confidence": 0.95,
        "language": "en"
      }
    }
  ]
}
```

### Get Document

#### GET /api/documents/:id

Get details of a specific document.

**Parameters**:
- `id`: Document ID

**Example Request**:
```http
GET /api/documents/doc123
Authorization: Bearer <token>
```

**Response**:
```json
{
  "success": true,
  "document": {
    "id": "doc123",
    "userId": "user456",
    "fileName": "invoice.pdf",
    "downloadURL": "https://storage.googleapis.com/...",
    "status": "completed",
    ...
  }
}
```

**Error Responses**:
- `404`: Document not found
- `403`: Access denied (not owner)

### Get Extracted Text

#### GET /api/documents/:id/extracted-text

Get extracted text and structured data for a document.

**Parameters**:
- `id`: Document ID

**Example Request**:
```http
GET /api/documents/doc123/extracted-text
Authorization: Bearer <token>
```

**Response**:
```json
{
  "success": true,
  "extractedText": {
    "id": "extract789",
    "documentId": "doc123",
    "text": "INVOICE\\n\\nDate: January 4, 2024\\n...",
    "structuredData": {
      "fileName": "invoice.pdf",
      "processingMethod": "ocr",
      "wordCount": 156,
      "characterCount": 892,
      "detectedLanguage": "en",
      "confidence": 0.95
    },
    "metadata": {
      "language": "en",
      "confidence": 0.95,
      "isMachineReadable": false
    }
  }
}
```

**Error Responses**:
- `404`: Document or extracted text not found
- `403`: Access denied

### Delete Document

#### DELETE /api/documents/:id

Delete a document and its associated data.

**Parameters**:
- `id`: Document ID

**Example Request**:
```http
DELETE /api/documents/doc123
Authorization: Bearer <token>
```

**Response**:
```json
{
  "success": true,
  "message": "Document deleted successfully"
}
```

**Error Responses**:
- `404`: Document not found
- `403`: Access denied (not owner)

### Update Document

#### PATCH /api/documents/:id

Update document metadata (fileName, tags, notes only).

**Parameters**:
- `id`: Document ID

**Request Body**:
```json
{
  "fileName": "new-name.pdf",
  "tags": ["invoice", "2024"],
  "notes": "Important document"
}
```

**Response**:
```json
{
  "success": true,
  "message": "Document updated successfully",
  "updates": {
    "fileName": "new-name.pdf",
    "tags": ["invoice", "2024"],
    "notes": "Important document",
    "updatedAt": "2024-01-04T11:00:00.000Z"
  }
}
```

---

## Search API

### Full-Text Search

#### POST /api/search

Search across extracted text of all user's documents.

**Request Body**:
```json
{
  "query": "invoice 2024",
  "limit": 20
}
```

**Response**:
```json
{
  "success": true,
  "count": 3,
  "query": "invoice 2024",
  "results": [
    {
      "documentId": "doc123",
      "extractedTextId": "extract789",
      "score": 1.0,
      "snippet": "...INVOICE\\n\\nDate: January 4, 2024\\nAmount...",
      "matchedTerms": ["invoice", "2024"],
      "document": {
        "id": "doc123",
        "fileName": "invoice.pdf",
        "status": "completed",
        ...
      }
    }
  ]
}
```

**Error Responses**:
- `400`: Missing or empty query

### Search Suggestions

#### GET /api/search/suggestions

Get search suggestions based on file names.

**Query Parameters**:
- `q`: Search query (min 2 characters)

**Example Request**:
```http
GET /api/search/suggestions?q=inv
Authorization: Bearer <token>
```

**Response**:
```json
{
  "success": true,
  "suggestions": [
    "invoice_2024.pdf",
    "inventory_report.docx"
  ]
}
```

---

## Admin API

All admin endpoints require admin role.

### Get Statistics

#### GET /api/admin/stats

Get system-wide statistics.

**Response**:
```json
{
  "success": true,
  "stats": {
    "users": {
      "total": 150
    },
    "documents": {
      "total": 1250,
      "recent": 45,
      "byStatus": {
        "pending": 5,
        "processing": 2,
        "completed": 1200,
        "failed": 43
      }
    }
  }
}
```

### List Users

#### GET /api/admin/users

Get all users.

**Query Parameters**:
- `limit` (optional): Number of results (default: 50)
- `offset` (optional): Pagination offset

**Response**:
```json
{
  "success": true,
  "count": 2,
  "users": [
    {
      "id": "user123",
      "email": "user@example.com",
      "displayName": "John Doe",
      "role": "user",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### Update User Role

#### PATCH /api/admin/users/:id/role

Update a user's role.

**Parameters**:
- `id`: User ID

**Request Body**:
```json
{
  "role": "admin"
}
```

**Response**:
```json
{
  "success": true,
  "message": "User role updated successfully"
}
```

**Error Responses**:
- `400`: Invalid role (must be 'user' or 'admin')
- `404`: User not found
- `403`: Requires admin access

### List All Documents

#### GET /api/admin/documents

Get all documents in the system.

**Query Parameters**:
- `status` (optional): Filter by status
- `limit` (optional): Number of results

**Response**: Same format as user documents list

### View Audit Logs

#### GET /api/admin/audit-logs

Get audit logs.

**Query Parameters**:
- `limit` (optional): Number of results (default: 100)
- `userId` (optional): Filter by user ID

**Response**:
```json
{
  "success": true,
  "count": 50,
  "logs": [
    {
      "id": "log123",
      "userId": "user456",
      "action": "document_uploaded",
      "documentId": "doc789",
      "timestamp": "2024-01-04T10:00:00.000Z",
      "metadata": {
        "fileName": "invoice.pdf"
      }
    }
  ]
}
```

---

## Error Responses

All error responses follow this format:

```json
{
  "success": false,
  "error": "Error Type",
  "message": "Detailed error message"
}
```

### HTTP Status Codes

- `200`: Success
- `400`: Bad Request (invalid input)
- `401`: Unauthorized (missing/invalid token)
- `403`: Forbidden (insufficient permissions)
- `404`: Not Found
- `429`: Too Many Requests (rate limit exceeded)
- `500`: Internal Server Error

---

## Rate Limiting

- **Window**: 15 minutes
- **Max Requests**: 100 per IP
- **Applies to**: All `/api/*` endpoints

When limit is exceeded:

```json
{
  "error": "Too many requests from this IP, please try again later."
}
```

---

## CORS

Allowed origins are configured via environment variable:

```env
ALLOWED_ORIGINS=http://localhost:3000,https://your-domain.com
```

CORS is enforced on all endpoints.

---

## Code Examples

### JavaScript/Node.js

```javascript
const axios = require('axios');

async function listDocuments(token) {
  try {
    const response = await axios.get('http://localhost:5000/api/documents', {
      headers: {
        'Authorization': `Bearer ${token}`
      },
      params: {
        status: 'completed',
        limit: 10
      }
    });
    
    console.log(response.data);
  } catch (error) {
    console.error('Error:', error.response.data);
  }
}
```

### Python

```python
import requests

def list_documents(token):
    headers = {
        'Authorization': f'Bearer {token}'
    }
    params = {
        'status': 'completed',
        'limit': 10
    }
    
    response = requests.get(
        'http://localhost:5000/api/documents',
        headers=headers,
        params=params
    )
    
    return response.json()
```

### cURL

```bash
# List documents
curl -X GET "http://localhost:5000/api/documents?status=completed" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Search documents
curl -X POST "http://localhost:5000/api/search" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"query": "invoice", "limit": 10}'

# Delete document
curl -X DELETE "http://localhost:5000/api/documents/doc123" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## Webhooks (Future Enhancement)

Webhook support for document processing events is planned for a future release.

Proposed events:
- `document.uploaded`
- `document.processing`
- `document.completed`
- `document.failed`

---

## SDK (Future Enhancement)

Official JavaScript/TypeScript SDK is planned:

```javascript
import TransformoDocs from 'transformodocs-sdk';

const client = new TransformoDocs({
  apiUrl: 'https://your-backend.com/api',
  getToken: () => firebase.auth().currentUser.getIdToken()
});

// List documents
const documents = await client.documents.list({ status: 'completed' });

// Search
const results = await client.search.query('invoice 2024');
```

---

## Best Practices

1. **Token Management**
   - Refresh tokens before they expire
   - Never expose tokens in URLs
   - Store securely (httpOnly cookies recommended)

2. **Error Handling**
   - Always check `success` field
   - Handle rate limiting with exponential backoff
   - Log errors for debugging

3. **Pagination**
   - Use `limit` and `offset` for large datasets
   - Default limit is 50, max is 100
   - Implement cursor-based pagination for better performance

4. **Performance**
   - Cache frequently accessed data
   - Use appropriate `limit` values
   - Filter on backend, not client

---

This API is subject to change. Check version compatibility before upgrading.

**Current API Version**: 1.0.0
