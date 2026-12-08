/**
 * Tap-to-talk speech recognition and phone TTS playback (F4).
 * Audio stays in the browser speech recognizer and is never stored.
 */

export function isSpeechRecognitionSupported() {
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function startListening({ lang = 'en', onResult, onError, onEnd }) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    onError?.('Tap-to-talk is not supported in this browser. Please type your message.');
    return () => {};
  }
  const rec = new SR();
  rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
  rec.interimResults = false;
  rec.maxAlternatives = 1;

  rec.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript || '';
    if (transcript) onResult?.(transcript);
  };
  rec.onerror = (e) => {
    onError?.(e.error === 'not-allowed' ? 'Microphone permission was denied.' : 'Could not hear clearly; please try again or type.');
  };
  rec.onend = () => onEnd?.();

  rec.start();
  return () => {
    try {
      rec.stop();
    } catch {
      // Ignore if already stopped
    }
  };
}

export function speakReply(text, lang = 'en') {
  if (!('speechSynthesis' in window) || !text) return false;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
  utter.rate = 0.95;
  window.speechSynthesis.speak(utter);
  return true;
}
