import type http from 'node:http';
import { answerAskEkamWithAi } from '../lib/opencodeAi.js';

export async function handleAskEkamAi(
  body: Record<string, unknown>,
  res: http.ServerResponse,
): Promise<void> {
  const question = typeof body.question === 'string' ? body.question.trim() : '';
  if (!question) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Question is required' }));
    return;
  }

  const snapshot =
    body.snapshot && typeof body.snapshot === 'object'
      ? (body.snapshot as Record<string, unknown>)
      : {};

  const aiAnswer = await answerAskEkamWithAi(question, snapshot);
  if (!aiAnswer) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ answer: null, provider: 'fallback' }));
    return;
  }

  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ answer: aiAnswer, provider: 'opencode' }));
}
