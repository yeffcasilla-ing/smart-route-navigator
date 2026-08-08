import { useEffect, useRef } from 'react';
import { Audio } from 'expo-av';
import { CONFIG } from '../constants/config';

const BACKEND = CONFIG.API_BASE_URL || 'http://localhost:8000';

export function useVoiceNavigation(instruction: string, enabled: boolean) {
  const lastInstructionRef = useRef<string>('');
  const soundRef = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    if (!enabled || !instruction || instruction === lastInstructionRef.current) return;
    lastInstructionRef.current = instruction;

    let isMounted = true;

    const playVoice = async () => {
      try {
        const text = encodeURIComponent(instruction);
        const url = `${BACKEND}/api/voice/synthesize?text=${text}`;
        
        // Verificar status antes de reproducir con Audio.Sound
        const res = await fetch(url);
        if (!res.ok || res.status === 204) return;

        if (!isMounted) return;

        // Limpiar audio previo si existía
        if (soundRef.current) {
          await soundRef.current.unloadAsync().catch(() => {});
          soundRef.current = null;
        }

        const { sound } = await Audio.Sound.createAsync(
          { uri: url },
          { shouldPlay: true }
        );

        if (!isMounted) {
          await sound.unloadAsync().catch(() => {});
          return;
        }

        soundRef.current = sound;
        sound.setOnPlaybackStatusUpdate((status) => {
          if (status.isLoaded && status.didJustFinish) {
            sound.unloadAsync().catch(() => {});
          }
        });
      } catch (e) {
        console.warn('[useVoiceNavigation] Error al reproducir voz:', e);
      }
    };

    playVoice();

    return () => {
      isMounted = false;
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
      }
    };
  }, [instruction, enabled]);
}
