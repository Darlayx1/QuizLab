import { useEffect, useRef, useState } from 'react';

interface UseQuizTimerOptions {
  /** Total duration in minutes; null for unlimited */
  durationMinutes: number | null;
  /** Whether the timer is actively running */
  active: boolean;
  /** Invoked once when countdown hits 0 */
  onTimeUp: (elapsedSeconds: number) => void;
}

export interface QuizTimerState {
  elapsedSeconds: number;
  remainingSeconds: number | null;
  totalSeconds: number | null;
  urgency: 'normal' | 'warning' | 'critical';
}

export function useQuizTimer({
  durationMinutes,
  active,
  onTimeUp,
}: UseQuizTimerOptions): QuizTimerState {
  const totalSeconds =
    durationMinutes !== null && durationMinutes > 0 ? Math.round(durationMinutes * 60) : null;

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const startTimeRef = useRef<number>(Date.now());
  const timeUpFiredRef = useRef(false);
  const onTimeUpRef = useRef(onTimeUp);

  useEffect(() => {
    onTimeUpRef.current = onTimeUp;
  }, [onTimeUp]);

  useEffect(() => {
    if (!active) return;
    startTimeRef.current = Date.now();
    timeUpFiredRef.current = false;
    setElapsedSeconds(0);

    const interval = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
      setElapsedSeconds(elapsed);

      if (totalSeconds !== null && elapsed >= totalSeconds && !timeUpFiredRef.current) {
        timeUpFiredRef.current = true;
        window.clearInterval(interval);
        onTimeUpRef.current(totalSeconds);
      }
    }, 500);

    return () => window.clearInterval(interval);
  }, [active, totalSeconds]);

  const remainingSeconds =
    totalSeconds !== null ? Math.max(0, totalSeconds - elapsedSeconds) : null;

  let urgency: 'normal' | 'warning' | 'critical' = 'normal';
  if (remainingSeconds !== null && totalSeconds !== null) {
    if (remainingSeconds <= 60) {
      urgency = 'critical';
    } else if (remainingSeconds <= totalSeconds * 0.2) {
      urgency = 'warning';
    }
  }

  return {
    elapsedSeconds,
    remainingSeconds,
    totalSeconds,
    urgency,
  };
}

export function formatDurationClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');

  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}
