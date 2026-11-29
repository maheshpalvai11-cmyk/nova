import type { VoiceState } from '../hooks/useVoiceTutor';
import {
  AlertCircle, Loader2, Mic, MicOff,
  Square, Volume2,
} from 'lucide-react';

interface VoiceVisualizerProps {
  state: VoiceState;
  audioLevel: number;
  isMuted?: boolean;
  continuousMode?: boolean;
  isSessionActive?: boolean;
  onMicClick: () => void;
  onInterrupt?: () => void;
  onStartSession?: () => void;
  onPauseSession?: () => void;
  onResumeSession?: () => void;
  onEndSession?: () => void;
  permissionDenied?: boolean;
  size?: number;
}

export function VoiceVisualizer({
  state,
  audioLevel,
  onMicClick,
  onInterrupt,
  permissionDenied,
  size,
}: VoiceVisualizerProps) {
  // Compute dynamic scale and wave bar heights based on audioLevel (0.0 to 1.0)
  const pulseScale = state === 'listening' ? 1 + audioLevel * 0.35 : state === 'speaking' ? 1.08 : 1;
  const auraGlow = state === 'listening' ? `${Math.round(audioLevel * 40 + 10)}px` : '15px';

  // Responsive stage dimensions that adapt to parent container size
  const stageSize = size ? Math.max(72, Math.min(240, size)) : 208;
  const btnSize = Math.round(stageSize * 0.54);
  const iconSize = Math.max(16, Math.min(36, Math.round(btnSize * 0.32)));
  const showText = btnSize >= 75;

  return (
    <div className="voice-visualizer-container flex flex-col items-center justify-center py-2 select-none w-full max-w-full mx-auto">
      {/* Voice Status Badge */}
      <div className="flex items-center gap-2 mb-2">
        {state === 'listening' ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#790b13] text-[#fff0dc] text-[11px] font-bold shadow-sm animate-pulse">
            <span className="w-2 h-2 rounded-full bg-[#fff0dc]" />
            Listening to your voice...
          </span>
        ) : state === 'speaking' ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800 shadow-sm animate-fadeIn">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            NOVA is speaking
          </span>
        ) : state === 'processing' ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-800 shadow-sm">
            <Loader2 size={12} className="animate-spin text-amber-700" />
            Thinking...
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#faf4ed] border border-[#eadccd] text-[11px] font-semibold text-muted">
            <span className="w-2 h-2 rounded-full bg-[#790b13]" />
            Voice Companion Ready
          </span>
        )}
      </div>

      {/* Central Interactive Orb Stage */}
      <div
        className="relative flex items-center justify-center"
        style={{ width: `${stageSize}px`, height: `${stageSize}px` }}
      >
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
            width: `${Math.round(stageSize * 0.77 * pulseScale)}px`,
            height: `${Math.round(stageSize * 0.77 * pulseScale)}px`,
            filter: `blur(${auraGlow})`,
          }}
        />

        {/* Large Central Tactile Control Button */}
        <button
          onClick={state === 'speaking' && onInterrupt ? onInterrupt : onMicClick}
          type="button"
          aria-label={
            state === 'listening'
              ? 'Listening to you. Tap to stop and send.'
              : state === 'speaking'
              ? 'NOVA speaking. Tap to stop speaking.'
              : state === 'processing'
              ? 'Formulating response...'
              : 'Tap to start listening'
          }
          style={{ width: `${btnSize}px`, height: `${btnSize}px` }}
          className={`relative z-10 rounded-full flex flex-col items-center justify-center shadow-xl transition-all duration-300 transform active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#790b13]/30 ${
            state === 'listening'
              ? 'bg-[#790b13] text-[#fff0dc] shadow-[#790b13]/40 scale-105'
              : state === 'speaking'
              ? 'bg-[#2a1215] text-[#fff0dc] shadow-[#c5852c]/30 hover:scale-105 cursor-pointer'
              : state === 'processing'
              ? 'bg-[#fff0dc] text-[#790b13] border-2 border-[#790b13]'
              : permissionDenied
              ? 'bg-rose-50 border-2 border-rose-300 text-rose-700'
              : 'bg-[#790b13] hover:bg-[#8f1019] text-[#fff0dc] hover:scale-105 shadow-[#790b13]/25'
          }`}
        >
          {state === 'listening' ? (
            <>
              <Square size={iconSize} fill="currentColor" className="animate-pulse" />
              {showText && <span className="text-[10px] font-bold tracking-wider uppercase mt-1">Stop</span>}
            </>
          ) : state === 'speaking' ? (
            <>
              <Square size={iconSize} fill="currentColor" />
              {showText && <span className="text-[10px] font-bold tracking-wider uppercase mt-1 text-amber-200">Stop</span>}
            </>
          ) : state === 'processing' ? (
            <>
              <Loader2 size={iconSize} className="animate-spin text-[#790b13]" />
              {showText && <span className="text-[10px] font-bold tracking-wider uppercase mt-1 text-[#790b13]">Thinking</span>}
            </>
          ) : permissionDenied ? (
            <>
              <MicOff size={iconSize} />
              {showText && <span className="text-[9px] font-bold tracking-wider uppercase mt-1">Blocked</span>}
            </>
          ) : (
            <>
              <Mic size={iconSize} />
              {showText && <span className="text-[10px] font-bold tracking-wider uppercase mt-1">Speak</span>}
            </>
          )}
        </button>
      </div>

      {/* Real-time Dynamic Waveform Bars */}
      <div className="flex items-center gap-1.5 h-9 mt-2 px-6 py-1.5 rounded-full bg-[#faf4ed]/90 border border-[#eadccd]/70 shadow-inner" aria-hidden="true">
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
          <p className="text-sm font-semibold text-[#790b13] flex items-center justify-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-[#790b13] animate-ping" />
            NOVA is listening... Speak your question, then tap Stop
          </p>
        ) : state === 'processing' ? (
          <p className="text-sm font-semibold text-[#c5852c] flex items-center justify-center gap-1.5">
            <Loader2 size={14} className="animate-spin" />
            NOVA is thinking and preparing your spoken answer...
          </p>
        ) : state === 'speaking' ? (
          <p className="text-sm font-semibold text-[#1e6945] flex items-center justify-center gap-1.5">
            <Volume2 size={14} className="animate-pulse" />
            NOVA is speaking... Tap Stop anytime to speak again
          </p>
        ) : permissionDenied ? (
          <p className="text-xs font-semibold text-rose-700 flex items-center justify-center gap-1">
            <AlertCircle size={14} />
            Microphone access was denied. Allow microphone permissions in your browser URL bar.
          </p>
        ) : (
          <p className="text-xs text-muted font-medium">
            Tap Start Listening to speak with NOVA
          </p>
        )}
      </div>

      {/* Simplified Voice Control Bar: Just Listening and Stopping */}
      <div className="flex items-center gap-2 mt-4 pt-3 border-t border-[#eadccd]/60 w-full justify-center">
        {state === 'listening' ? (
          <button
            type="button"
            onClick={onMicClick}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#790b13] hover:bg-[#8f1019] text-[#fff0dc] text-xs font-bold rounded-xl shadow-md transition-all active:scale-95"
            title="Stop listening and get answer"
          >
            <Square size={13} fill="currentColor" />
            <span>Stop Listening</span>
          </button>
        ) : state === 'speaking' ? (
          <button
            type="button"
            onClick={onInterrupt || onMicClick}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95"
            title="Stop NOVA speaking and ask your next question"
          >
            <Square size={13} fill="currentColor" />
            <span>Stop Speaking</span>
          </button>
        ) : state === 'processing' ? (
          <div className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#faf4ed] text-[#790b13] border border-[#eadccd] rounded-xl text-xs font-bold">
            <Loader2 size={14} className="animate-spin" />
            <span>Thinking...</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={onMicClick}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#790b13] hover:bg-[#8f1019] text-[#fff0dc] text-xs font-bold rounded-xl shadow-md transition-all active:scale-95"
            title="Start listening"
          >
            <Mic size={15} />
            <span>Start Listening</span>
          </button>
        )}
      </div>
    </div>
  );
}
