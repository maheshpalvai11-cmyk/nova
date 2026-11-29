import type { VoiceState } from '../hooks/useVoiceTutor';
import { AlertCircle, Loader2, Mic, MicOff, Volume2 } from 'lucide-react';

interface VoiceVisualizerProps {
  state: VoiceState;
  audioLevel: number;
  isMuted: boolean;
  onMicClick: () => void;
  permissionDenied?: boolean;
}

export function VoiceVisualizer({
  state,
  audioLevel,
  isMuted,
  onMicClick,
  permissionDenied,
}: VoiceVisualizerProps) {
  // Compute dynamic scale and wave bar heights based on audioLevel (0.0 to 1.0)
  const pulseScale = state === 'listening' ? 1 + audioLevel * 0.35 : state === 'speaking' ? 1.08 : 1;
  const auraGlow = state === 'listening' ? `${Math.round(audioLevel * 40 + 10)}px` : '15px';

  return (
    <div className="voice-visualizer-container flex flex-col items-center justify-center py-6 select-none">
      {/* Central Interactive Orb / Button Stage */}
      <div className="relative flex items-center justify-center w-56 h-56">
        {/* Orbital ambient rings */}
        <div
          className={`absolute inset-0 rounded-full border transition-all duration-700 pointer-events-none ${
            state === 'listening'
              ? 'border-[#790b13]/40 animate-ping opacity-60'
              : state === 'speaking'
              ? 'border-[#c5852c]/40 animate-pulse opacity-50'
              : state === 'processing'
              ? 'border-[#790b13]/30 animate-spin border-dashed'
              : 'border-[#790b13]/15 opacity-30'
          }`}
          style={{ transform: `scale(${pulseScale * 1.15})` }}
        />

        {/* Outer Aura Glow */}
        <div
          className={`absolute rounded-full transition-all duration-300 pointer-events-none ${
            state === 'listening'
              ? 'bg-[#790b13]/15'
              : state === 'speaking'
              ? 'bg-[#c5852c]/15'
              : state === 'processing'
              ? 'bg-[#790b13]/10'
              : 'bg-[#fff0dc]/50'
          }`}
          style={{
            width: `${160 * pulseScale}px`,
            height: `${160 * pulseScale}px`,
            filter: `blur(${auraGlow})`,
          }}
        />

        {/* Large Central Tactile Control Button */}
        <button
          onClick={onMicClick}
          type="button"
          aria-label={
            state === 'listening'
              ? 'Stop listening'
              : state === 'speaking'
              ? 'Stop speaking'
              : state === 'processing'
              ? 'Processing speech'
              : 'Start speaking with NOVA'
          }
          className={`relative z-10 w-28 h-28 rounded-full flex flex-col items-center justify-center shadow-xl transition-all duration-300 transform active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#790b13]/30 ${
            state === 'listening'
              ? 'bg-[#790b13] text-[#fff0dc] shadow-[#790b13]/40 scale-105'
              : state === 'speaking'
              ? 'bg-[#2a1215] text-[#fff0dc] shadow-[#c5852c]/30'
              : state === 'processing'
              ? 'bg-[#fff0dc] text-[#790b13] border-2 border-[#790b13]'
              : permissionDenied
              ? 'bg-rose-50 border-2 border-rose-300 text-rose-700'
              : 'bg-[#790b13] hover:bg-[#8f1019] text-[#fff0dc] hover:scale-105 shadow-[#790b13]/25'
          }`}
        >
          {state === 'listening' ? (
            <>
              <Mic size={38} className="animate-pulse" />
              <span className="text-[10px] font-bold tracking-wider uppercase mt-1">Listening</span>
            </>
          ) : state === 'speaking' ? (
            <>
              <Volume2 size={38} className="animate-bounce" />
              <span className="text-[10px] font-bold tracking-wider uppercase mt-1">Speaking</span>
            </>
          ) : state === 'processing' ? (
            <>
              <Loader2 size={38} className="animate-spin text-[#790b13]" />
              <span className="text-[10px] font-bold tracking-wider uppercase mt-1 text-[#790b13]">Thinking</span>
            </>
          ) : permissionDenied ? (
            <>
              <MicOff size={36} />
              <span className="text-[9px] font-bold tracking-wider uppercase mt-1">Blocked</span>
            </>
          ) : (
            <>
              <Mic size={38} />
              <span className="text-[10px] font-bold tracking-wider uppercase mt-1">Tap to speak</span>
            </>
          )}
        </button>
      </div>

      {/* Real-time Dynamic Waveform Bars (Active when Listening or Speaking) */}
      <div className="flex items-center gap-1.5 h-10 mt-3 px-6 py-2 rounded-full bg-[#faf4ed]/80 border border-[#eadccd]/60 shadow-sm" aria-hidden="true">
        {[0.4, 0.7, 1.0, 0.8, 0.5, 0.9, 0.6, 0.3, 0.7, 0.9, 0.4].map((multiplier, idx) => {
          let heightPercent = 20;
          if (state === 'listening') {
            heightPercent = Math.max(15, Math.min(100, (audioLevel * 100 * multiplier) + 20));
          } else if (state === 'speaking') {
            heightPercent = Math.max(20, Math.sin(Date.now() / 200 + idx) * 35 + 50);
          } else if (state === 'processing') {
            heightPercent = Math.max(15, Math.sin((idx / 2) + (Date.now() / 150)) * 25 + 35);
          }

          return (
            <span
              key={idx}
              className={`w-1 rounded-full transition-all duration-150 ${
                state === 'listening'
                  ? 'bg-[#790b13]'
                  : state === 'speaking'
                  ? 'bg-[#c5852c]'
                  : state === 'processing'
                  ? 'bg-[#790b13]/50'
                  : 'bg-[#eadccd]'
              }`}
              style={{
                height: `${heightPercent}%`,
              }}
            />
          );
        })}
      </div>

      {/* State Status Caption & Guidance */}
      <div className="mt-3 text-center">
        {state === 'listening' ? (
          <p className="text-sm font-medium text-[#790b13] flex items-center justify-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-[#790b13] animate-ping" />
            NOVA is listening to your voice... Speak clearly
          </p>
        ) : state === 'processing' ? (
          <p className="text-sm font-medium text-[#c5852c] flex items-center justify-center gap-1.5">
            <Loader2 size={14} className="animate-spin" />
            Formulating your personalized answer...
          </p>
        ) : state === 'speaking' ? (
          <p className="text-sm font-medium text-[#1e6945] flex items-center justify-center gap-1.5">
            <Volume2 size={14} className="animate-pulse" />
            NOVA is explaining aloud {isMuted && '(Muted)'}
          </p>
        ) : permissionDenied ? (
          <p className="text-xs font-semibold text-rose-700 flex items-center justify-center gap-1">
            <AlertCircle size={14} />
            Microphone access denied. Click the lock/permission icon in your browser URL bar to allow.
          </p>
        ) : (
          <p className="text-xs text-muted font-medium">
            Tap the microphone to ask questions in English, Hindi, or Telugu
          </p>
        )}
      </div>
    </div>
  );
}
