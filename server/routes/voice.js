import express from 'express';
import { requireAuth } from '../middleware.js';
import { config } from '../config.js';

/**
 * /api/voice: Audio is transcribed to text and immediately discarded (never stored).
 */
export function createVoiceRouter(store) {
  const router = express.Router();
  router.use(requireAuth(store));

  router.post('/transcribe', async (req, res) => {
    const { transcript, audioBase64 } = req.body || {};

    // If browser Web Speech API already provided transcript, return cleanly without storing audio.
    if (typeof transcript === 'string' && transcript.trim()) {
      return res.json({
        text: transcript.trim(),
        audioDiscarded: true,
      });
    }

    // Optional Azure Speech-to-Text REST call if configured and audio provided
    if (audioBase64 && config.azureSpeech.key) {
      try {
        const audioBuffer = Buffer.from(audioBase64, 'base64');
        const url = `https://${config.azureSpeech.region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=en-IN`;
        const sttRes = await fetch(url, {
          method: 'POST',
          headers: {
            'Ocp-Apim-Subscription-Key': config.azureSpeech.key,
            'Content-Type': 'audio/wav',
          },
          body: audioBuffer,
          signal: AbortSignal.timeout(8000),
        });
        if (sttRes.ok) {
          const data = await sttRes.json();
          return res.json({
            text: data.DisplayText || '',
            audioDiscarded: true,
          });
        }
      } catch {
        // Ignore and return fallback prompt
      }
    }

    return res.status(400).json({
      error: 'Voice transcription is unavailable on this browser; please type your message.',
      audioDiscarded: true,
    });
  });

  return router;
}
