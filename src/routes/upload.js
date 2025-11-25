import express from 'express';
import multer from 'multer';
import { db } from '../config/firebase.js';
import ContentProcessor from '../services/contentProcessor.js';
import { UploadedContent } from '../models/advancedModels.js';

const router = express.Router();

const processor = new ContentProcessor(process.env.GEMINI_API_KEY);

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Upload and process content
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    const { userId, type } = req.body;
    const file = req.file;

    if (!file && type !== 'url') {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    let extractedText = '';
    let storageUrl = '';

    // Handle different content types
    if (type === 'url') {
      const { url } = req.body;
      extractedText = await processor.extractFromUrl(url);
      storageUrl = url;
    } else if (type === 'pdf' || type === 'image') {
      // In production, upload to Firebase Storage and use OCR/PDF parser
      // For now, simulate extraction
      extractedText = `Extracted text from ${file.originalname}. This would contain actual content in production.`;
      storageUrl = `gs://bucket/${userId}/${Date.now()}_${file.originalname}`;
    }

    const content = new UploadedContent({
      userId,
      type,
      originalName: file ? file.originalname : 'URL',
      storageUrl,
      extractedText,
      uploadDate: new Date()
    });

    const docRef = await db().collection('uploadedContent').add(JSON.parse(JSON.stringify(content)));

    // Process in background (in production, use queue)
    processContentAsync(docRef.id, extractedText, type);

    res.json({ 
      success: true, 
      contentId: docRef.id,
      message: 'Content uploaded. Processing in background...'
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get processed content
router.get('/:contentId', async (req, res) => {
  try {
    const { contentId } = req.params;

    const doc = await db().collection('uploadedContent').doc(contentId).get();
    if (!doc.exists) {
      return res.status(404).json({ error: 'Content not found' });
    }

    res.json({ id: doc.id, ...doc.data() });
  } catch (error) {
    console.error('Fetch content error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get user uploads
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const snapshot = await db().collection('uploadedContent')
      .where('userId', '==', userId)
      .orderBy('uploadDate', 'desc')
      .limit(50)
      .get();

    const uploads = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.json(uploads);
  } catch (error) {
    console.error('Fetch uploads error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Process from URL
router.post('/process-url', async (req, res) => {
  try {
    const { userId, url } = req.body;

    const extractedText = await processor.extractFromUrl(url);

    const content = new UploadedContent({
      userId,
      type: 'url',
      originalName: url,
      storageUrl: url,
      extractedText,
      uploadDate: new Date()
    });

    const docRef = await db().collection('uploadedContent').add(JSON.parse(JSON.stringify(content)));

    // Process immediately for URLs
    const generated = await processor.processUploadedContent(extractedText, 'url');
    
    await db().collection('uploadedContent').doc(docRef.id).update({
      processed: true,
      generatedContent: generated
    });

    res.json({ 
      success: true, 
      contentId: docRef.id,
      generatedContent: generated
    });
  } catch (error) {
    console.error('Process URL error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Background processing function
async function processContentAsync(contentId, extractedText, type) {
  try {
    const generated = await processor.processUploadedContent(extractedText, type);
    
    await db().collection('uploadedContent').doc(contentId).update({
      processed: true,
      generatedContent: generated
    });

    console.log(`Content ${contentId} processed successfully`);
  } catch (error) {
    console.error(`Processing error for ${contentId}:`, error);
  }
}

export default router;
