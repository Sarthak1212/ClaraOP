import { Router } from 'express';
import OpenAI from 'openai';
import auth from '../middleware/auth.js';

const router = Router();

// InvokeLLM — replaces base44.integrations.Core.InvokeLLM
router.post('/invoke-llm', auth, async (req, res) => {
  try {
    const { prompt, response_json_schema } = req.body;
    if (!prompt) return res.status(400).json({ error: 'prompt is required' });

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const messages = [{ role: 'user', content: prompt }];
    const params = { model: 'gpt-4o-mini', messages, temperature: 0.3 };

    if (response_json_schema) {
      params.response_format = { type: 'json_object' };
      messages.unshift({
        role: 'system',
        content: `Respond with valid JSON matching this schema: ${JSON.stringify(response_json_schema)}`
      });
    }

    const completion = await openai.chat.completions.create(params);
    const content = completion.choices[0].message.content;

    if (response_json_schema) {
      return res.json(JSON.parse(content));
    }
    res.json(content);
  } catch (err) {
    console.error('LLM error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

export default router;
