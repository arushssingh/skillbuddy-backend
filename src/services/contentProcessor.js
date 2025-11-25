import axios from 'axios';

const GEMINI_MODEL = 'gemini-2.0-flash-lite';

class ContentProcessor {
  constructor(geminiApiKey) {
    this.apiKey = geminiApiKey;
  }

  /**
   * Process uploaded content and generate study materials
   */
  async processUploadedContent(extractedText, contentType) {
    const prompt = `
You are an AI tutor. A student uploaded ${contentType} content. Generate comprehensive study materials.

Content:
${extractedText.substring(0, 5000)} // Limit to avoid token overflow

Generate the following in JSON format:
1. "summary": A concise summary (3-4 sentences)
2. "notes": Structured notes with headings and key points
3. "flashcards": Array of {front, back} objects (10-15 cards)
4. "mcqs": Array of {question, options: [4 options], correctAnswer: index} (5-8 questions)
5. "fillInBlanks": Array of {sentence: "...___ ...", answer: ""} (5 items)
6. "mindmap": {central: "topic", branches: [{name: "", subbranches: []}]}
7. "keyTopics": Array of main topic strings

Return ONLY valid JSON, no markdown.
    `;

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${this.apiKey}`;
      const response = await axios.post(url, {
        contents: [{ parts: [{ text: prompt }] }]
      });
      const text = response.data.candidates[0]?.content?.parts[0]?.text || '';
      const jsonMatch = text.trim().match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return this.getDefaultContent();
    } catch (error) {
      console.error('Content processing error:', error);
      return this.getDefaultContent();
    }
  }

  /**
   * Moderate forum post for spam
   */
  async moderateForumPost(title, content) {
    const prompt = `
Analyze this forum post for spam, inappropriate content, or low quality.

Title: ${title}
Content: ${content}

Return JSON: {"isSpam": boolean, "reason": "explanation", "qualityScore": 0-100}

Return ONLY valid JSON, no markdown.
    `;

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${this.apiKey}`;
      const response = await axios.post(url, {
        contents: [{ parts: [{ text: prompt }] }]
      });
      const text = response.data.candidates[0]?.content?.parts[0]?.text || '';
      const jsonMatch = text.trim().match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return { isSpam: false, reason: 'Auto-approved', qualityScore: 50 };
    } catch (error) {
      console.error('Moderation error:', error);
      return { isSpam: false, reason: 'Error in moderation', qualityScore: 50 };
    }
  }

  /**
   * Score and rank forum answers
   */
  async scoreForumAnswer(question, answer) {
    const prompt = `
Rate this answer to a student question on a scale of 0-100.

Question: ${question}
Answer: ${answer}

Consider: accuracy, clarity, completeness, helpfulness.

Return JSON: {"score": 0-100, "highlights": "what makes it good/bad", "verified": boolean}

Return ONLY valid JSON, no markdown.
    `;

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${this.apiKey}`;
      const response = await axios.post(url, {
        contents: [{ parts: [{ text: prompt }] }]
      });
      const text = response.data.candidates[0]?.content?.parts[0]?.text || '';
      const jsonMatch = text.trim().match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return { score: 50, highlights: 'Standard answer', verified: false };
    } catch (error) {
      console.error('Answer scoring error:', error);
      return { score: 50, highlights: 'Error in scoring', verified: false };
    }
  }

  /**
   * Generate summary of forum discussion
   */
  async summarizeForum(post, answers) {
    const prompt = `
Summarize this forum discussion in 2-3 sentences.

Question: ${post.title}
${post.content}

Top Answers:
${answers.slice(0, 3).map((a, i) => `${i + 1}. ${a.content}`).join('\n\n')}

Provide a clear, actionable summary of the key insights.
    `;

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${this.apiKey}`;
      const response = await axios.post(url, {
        contents: [{ parts: [{ text: prompt }] }]
      });
      const text = response.data.candidates[0]?.content?.parts[0]?.text || '';
      return text.trim();
    } catch (error) {
      console.error('Summary error:', error);
      return 'Discussion summary unavailable.';
    }
  }

  /**
   * Extract text from URL
   */
  async extractFromUrl(url) {
    try {
      // Fetch the URL content
      const response = await axios.get(url, {
        timeout: 10000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      
      // Simple HTML parsing - extract text content
      let text = response.data;
      
      // Remove script and style tags
      text = text.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
      text = text.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');
      
      // Remove HTML tags
      text = text.replace(/<[^>]+>/g, ' ');
      
      // Clean up whitespace
      text = text.replace(/\s+/g, ' ').trim();
      
      // Limit to first 10000 characters to avoid overwhelming the AI
      return text.substring(0, 10000);
    } catch (error) {
      console.error('URL extraction error:', error.message);
      // Return placeholder if URL fetch fails
      return `Failed to extract content from ${url}. Please try a different URL or ensure it's publicly accessible.`;
    }
  }

  getDefaultContent() {
    return {
      summary: 'Content processed successfully.',
      notes: 'Notes will be generated from the uploaded content.',
      flashcards: [],
      mcqs: [],
      fillInBlanks: [],
      mindmap: { central: 'Main Topic', branches: [] },
      keyTopics: []
    };
  }
}

export default ContentProcessor;
