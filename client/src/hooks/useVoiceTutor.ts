import { useCallback, useEffect, useRef, useState } from 'react';

export type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking' | 'paused' | 'error';
export type VoiceLanguage = 'en-IN' | 'en-US' | 'hi-IN' | 'te-IN';

export interface UseVoiceTutorOptions {
  onTranscriptComplete?: (finalTranscript: string) => void;
  onError?: (errorMessage: string) => void;
  autoSubmit?: boolean;
}

export function cleanMarkdownForSpeech(markdown: string): string {
  if (!markdown) return '';
  return markdown
    // Remove code blocks and summarize them cleanly
    .replace(/```[\s\S]*?```/g, ' Code snippet provided on screen. ')
    // Remove inline code
    .replace(/`([^`]+)`/g, '$1')
    // Remove images and links [text](url) -> text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    // Remove headers #, ##, etc.
    .replace(/^#{1,6}\s+/gm, '')
    // Remove bold and italics
    .replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, '$1')
    // Remove blockquotes >
    .replace(/^>\s+/gm, '')
    // Remove table formatting
    .replace(/\|[^\n]+\|/g, '')
    // Remove list markers -, *, 1., 2.
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    // Remove horizontal rules
    .replace(/^[-*_]{3,}\s*$/gm, '')
    // Clean up multiple spaces and newlines
    .replace(/\s+/g, ' ')
    .trim();
}

export function useVoiceTutor(options: UseVoiceTutorOptions = {}) {
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<VoiceLanguage>('en-IN');
  const [isSupported, setIsSupported] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [lastSpokenText, setLastSpokenText] = useState('');

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  // Initialize browser feature detection
  useEffect(() => {
    const hasSpeechRec = typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
    const hasSpeechSynth = typeof window !== 'undefined' && 'speechSynthesis' in window;
    setIsSupported(hasSpeechRec && hasSpeechSynth);
  }, []);

  // Audio level monitoring using Web Audio API
  const startAudioMeter = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      setPermissionDenied(false);

      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioContextClass();
      audioContextRef.current = audioCtx;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.5;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateMeter = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const average = sum / dataArray.length;
        // Normalize between 0 and 1
        const level = Math.min(1, Math.max(0, average / 128));
        setAudioLevel(level);
        animationFrameRef.current = requestAnimationFrame(updateMeter);
      };

      updateMeter();
    } catch (err: unknown) {
      console.warn('[VoiceTutor] Microphone permission or audio meter error:', err);
      if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
        setPermissionDenied(true);
      }
    }
  }, []);

  const stopAudioMeter = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      void audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    setAudioLevel(0);
  }, []);

  // Text-To-Speech function
  const speak = useCallback((rawText: string, langOverride?: VoiceLanguage) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isMuted) return;

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const cleanText = cleanMarkdownForSpeech(rawText);
    if (!cleanText) return;

    setLastSpokenText(rawText);
    const targetLang = langOverride || selectedLanguage;
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = targetLang;
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    // Pick highest quality available voice
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      // Find exact language match or Google/Microsoft natural voice
      const exactVoice = voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase() && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Microsoft') || v.name.includes('Siri')));
      const fallbackVoice = voices.find((v) => v.lang.toLowerCase().startsWith(targetLang.slice(0, 2).toLowerCase())) || voices.find((v) => v.default);
      if (exactVoice) {
        utterance.voice = exactVoice;
      } else if (fallbackVoice) {
        utterance.voice = fallbackVoice;
      }
    }

    utterance.onstart = () => {
      setVoiceState('speaking');
    };

    utterance.onend = () => {
      setVoiceState('idle');
      currentUtteranceRef.current = null;
    };

    utterance.onerror = (event) => {
      // Normal lifecycle cancellations (user interrupted or navigated away) are handled silently
      if (event.error === 'canceled' || event.error === 'interrupted') {
        setVoiceState('idle');
        currentUtteranceRef.current = null;
        return;
      }
      console.warn('[VoiceTutor] Speech synthesis error:', event.error);
      setVoiceState('idle');
      currentUtteranceRef.current = null;
    };

    currentUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [isMuted, selectedLanguage]);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      currentUtteranceRef.current = null;
      if (voiceState === 'speaking') {
        setVoiceState('idle');
      }
    }
  }, [voiceState]);

  const replayLast = useCallback(() => {
    if (lastSpokenText) {
      speak(lastSpokenText);
    }
  }, [lastSpokenText, speak]);

  // Speech Recognition (Speech-to-Text)
  const startListening = useCallback(async () => {
    if (typeof window === 'undefined') return;
    const SpeechRecClass = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecClass) {
      setIsSupported(false);
      optionsRef.current.onError?.('Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.');
      return;
    }

    // Stop ongoing speech before listening
    stopSpeaking();
    setTranscript('');
    setInterimTranscript('');

    try {
      await startAudioMeter();
    } catch {
      // Audio meter failure should not prevent recognition
    }

    try {
      const recognition = new SpeechRecClass();
      recognitionRef.current = recognition;
      recognition.lang = selectedLanguage;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      let completeTranscript = '';

      recognition.onstart = () => {
        setVoiceState('listening');
        setPermissionDenied(false);
      };

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let currentInterim = '';
        let currentFinal = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            currentFinal += result[0].transcript;
          } else {
            currentInterim += result[0].transcript;
          }
        }

        if (currentFinal) {
          completeTranscript = (completeTranscript + ' ' + currentFinal).trim();
          setTranscript(completeTranscript);
        }
        setInterimTranscript(currentInterim);
      };

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        stopAudioMeter();

        // Normal lifecycle events (user cancelled/aborted, or silence timeout) should be handled silently
        if (event.error === 'aborted' || event.error === 'no-speech') {
          setVoiceState('idle');
          return;
        }

        console.warn('[VoiceTutor] Speech recognition error:', event.error);

        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setPermissionDenied(true);
          setVoiceState('error');
          optionsRef.current.onError?.('Microphone access was denied. Please allow microphone permissions in your browser address bar.');
        } else if (event.error === 'network') {
          setVoiceState('error');
          optionsRef.current.onError?.('Network error during speech recognition. Please check your internet connection.');
        } else {
          setVoiceState('idle');
        }
      };

      recognition.onend = () => {
        stopAudioMeter();
        setInterimTranscript('');

        const finalResult = completeTranscript.trim();
        if (finalResult) {
          if (optionsRef.current.autoSubmit !== false) {
            setVoiceState('processing');
          } else {
            setVoiceState('idle');
          }
          optionsRef.current.onTranscriptComplete?.(finalResult);
        } else {
          setVoiceState('idle');
        }
      };

      recognition.start();
    } catch (err: unknown) {
      console.warn('[VoiceTutor] Failed to start speech recognition:', err);
      stopAudioMeter();
      setVoiceState('idle');
    }
  }, [selectedLanguage, startAudioMeter, stopAudioMeter, stopSpeaking]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    stopAudioMeter();
  }, [stopAudioMeter]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    stopListening();
    stopSpeaking();
    setTranscript('');
    setInterimTranscript('');
    setVoiceState('idle');
  }, [stopListening, stopSpeaking]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
      stopAudioMeter();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [stopAudioMeter]);

  return {
    voiceState,
    setVoiceState,
    transcript,
    setTranscript,
    interimTranscript,
    audioLevel,
    isMuted,
    selectedLanguage,
    setSelectedLanguage,
    isSupported,
    permissionDenied,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    replayLast,
    toggleMute,
    reset,
  };
}
