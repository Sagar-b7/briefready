import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';

/**
 * English voice-to-text input using the browser's Web Speech API.
 * Transcribes speech into editable text for user review before submission.
 */
export default function VoiceInputButton({ onTranscript, className = '' }) {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const [note, setNote] = useState('');
  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSupported(false);
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = 'en-US';
    rec.continuous = true;
    rec.interimResults = false;

    rec.onresult = (event) => {
      let chunk = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) {
          chunk += event.results[i][0].transcript + ' ';
        }
      }
      if (chunk.trim()) {
        onTranscript?.(chunk.trim());
      }
    };

    rec.onerror = () => {
      setListening(false);
      setNote('Microphone permission denied or unavailable.');
    };
    rec.onend = () => {
      setListening(false);
    };

    recognitionRef.current = rec;
    return () => {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    };
  }, [onTranscript]);

  const toggle = () => {
    if (!recognitionRef.current) return;
    setNote('');
    if (listening) {
      recognitionRef.current.stop();
      setListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setListening(true);
      } catch {
        setNote('Could not start voice capture.');
      }
    }
  };

  if (!supported) return null;

  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={toggle}
        title="Speak your English project request (review transcribed text before submitting)"
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[13px] font-mono uppercase tracking-wider border transition-colors rounded-paper ${
          listening
            ? 'bg-missing text-white border-missing'
            : 'bg-paper text-ink-soft border-paper-deep hover:border-ink hover:text-ink'
        } ${className}`}
      >
        {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
        {listening ? 'Stop Voice' : 'Voice Input (EN)'}
      </button>
      {note && <span className="text-[13px] font-mono text-missing">{note}</span>}
    </div>
  );
}
