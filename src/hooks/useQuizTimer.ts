import { useEffect, useRef, useState } from 'react';

interface UseQuizTimerOptions {
  /** Total duration in minutes; null for unlimited */
  durationMinutes: number | null;
  /** Whether the timer is actively running */
  active: boolean;
  /** Initial elapsed seconds when resuming a persisted or interrupted session */
  initialElapsedSeconds?: number;
  /** Optional callback fired when elapsed seconds changes */
  onElapsedChange?: (elapsedSeconds: number) => void;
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
  initialElapsedSeconds = 0,
  onElapsedChange,
  onTimeUp,
}: UseQuizTimerOptions): QuizTimerState {
  const totalSeconds =
    durationMinutes !== null && durationMinutes > 0 ? Math.round(durationMinutes * 60) : null;

  const [elapsedSeconds, setElapsedSeconds] = useState(initialElapsedSeconds);
  const baseElapsedRef = useRef<number>(initialElapsedSeconds);
  const startTimeRef = useRef<number>(Date.now());
  const timeUpFiredRef = useRef(false);
  const onTimeUpRef = useRef(onTimeUp);
  const onElapsedChangeRef = useRef(onElapsedChange);
  const lastReportedRef = useRef<number>(initialElapsedSeconds);

  useEffect(() => {
    onTimeUpRef.current = onTimeUp;
  }, [onTimeUp]);

  useEffect(() => {
    onElapsedChangeRef.current = onElapsedChange;
  }, [onElapsedChange]);

  useEffect(() => {
    if (!active) return;

    baseElapsedRef.current = initialElapsedSeconds;
    startTimeRef.current = Date.now();
    timeUpFiredRef.current = false;
    setElapsedSeconds(initialElapsedSeconds);
    lastReportedRef.current = initialElapsedSeconds;

    if (totalSeconds !== null && initialElapsedSeconds >= totalSeconds) {
      timeUpFiredRef.current = true;
      onTimeUpRef.current(totalSeconds);
      return;
    }

    const interval = window.setInterval(() => {
      const delta = Math.floor((Date.now() - startTimeRef.current) / 1000);
      const elapsed = baseElapsedRef.current + delta;
      setElapsedSeconds(elapsed);

      if (elapsed !== lastReportedRef.current) {
        lastReportedRef.current = elapsed;
        onElapsedChangeRef.current?.(elapsed);
      }

      if (totalSeconds !== null && elapsed >= totalSeconds && !timeUpFiredRef.current) {
        timeUpFiredRef.current = true;
        window.clearInterval(interval);
        onTimeUpRef.current(totalSeconds);
      }
    }, 500);

    return () => window.clearInterval(interval);
    // Intentionally reset start anchor only when active/totalSeconds changes, preserving resumed initialElapsedSeconds
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

interface UsePerQuestionTimerOptions {
  /** Seconds allowed per question; null disables per-question countdown */
  secondsPerQuestion: number | null;
  /** Unique key per active question (resets countdown when key changes) */
  questionKey: string | number;
  /** Whether the timer is actively running */
  active: boolean;
  /** Initial elapsed seconds on the current question (for resume) */
  initialQuestionElapsed?: number;
  /** Optional callback fired when current question elapsed seconds changes */
  onQuestionElapsedChange?: (seconds: number) => void;
  /** Invoked once when current question countdown hits 0 */
  onQuestionTimeUp: () => void;
}

export interface PerQuestionTimerState {
  remainingSeconds: number | null;
  totalSeconds: number | null;
  progressRatio: number;
  urgency: 'normal' | 'warning' | 'critical';
}

export function usePerQuestionTimer({
  secondsPerQuestion,
  questionKey,
  active,
  initialQuestionElapsed = 0,
  onQuestionElapsedChange,
  onQuestionTimeUp,
}: UsePerQuestionTimerOptions): PerQuestionTimerState {
  const totalSeconds =
    secondsPerQuestion !== null && secondsPerQuestion > 0
      ? Math.round(secondsPerQuestion)
      : null;

  const [questionElapsed, setQuestionElapsed] = useState(initialQuestionElapsed);
  const startTimeRef = useRef<number>(Date.now());
  const baseElapsedRef = useRef<number>(initialQuestionElapsed);
  const firedRef = useRef(false);
  const onTimeUpRef = useRef(onQuestionTimeUp);
  const onChangeRef = useRef(onQuestionElapsedChange);
  const lastReportedRef = useRef<number>(initialQuestionElapsed);
  const firstRunRef = useRef(true);

  useEffect(() => {
    onTimeUpRef.current = onQuestionTimeUp;
  }, [onQuestionTimeUp]);

  useEffect(() => {
    onChangeRef.current = onQuestionElapsedChange;
  }, [onQuestionElapsedChange]);

  useEffect(() => {
    if (!active || totalSeconds === null) return;

    const initialForRun = firstRunRef.current ? initialQuestionElapsed : 0;
    firstRunRef.current = false;

    baseElapsedRef.current = initialForRun;
    startTimeRef.current = Date.now();
    firedRef.current = false;
    setQuestionElapsed(initialForRun);
    lastReportedRef.current = initialForRun;
    onChangeRef.current?.(initialForRun);

    if (initialForRun >= totalSeconds) {
      firedRef.current = true;
      onTimeUpRef.current();
      return;
    }

    const interval = window.setInterval(() => {
      const delta = Math.floor((Date.now() - startTimeRef.current) / 1000);
      const elapsed = baseElapsedRef.current + delta;
      setQuestionElapsed(elapsed);

      if (elapsed !== lastReportedRef.current) {
        lastReportedRef.current = elapsed;
        onChangeRef.current?.(elapsed);
      }

      if (elapsed >= totalSeconds && !firedRef.current) {
        firedRef.current = true;
        window.clearInterval(interval);
        onTimeUpRef.current();
      }
    }, 250);

    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, totalSeconds, questionKey]);

  const remainingSeconds =
    totalSeconds !== null ? Math.max(0, totalSeconds - questionElapsed) : null;
  const progressRatio =
    totalSeconds !== null && remainingSeconds !== null
      ? Math.max(0, Math.min(100, (remainingSeconds / totalSeconds) * 100))
      : 100;

  let urgency: 'normal' | 'warning' | 'critical' = 'normal';
  if (remainingSeconds !== null && totalSeconds !== null) {
    if (remainingSeconds <= Math.min(10, Math.ceil(totalSeconds * 0.2))) {
      urgency = 'critical';
    } else if (remainingSeconds <= Math.ceil(totalSeconds * 0.35)) {
      urgency = 'warning';
    }
  }

  return {
    remainingSeconds,
    totalSeconds,
    progressRatio,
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
