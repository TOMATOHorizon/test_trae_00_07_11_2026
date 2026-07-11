import { useEffect, useCallback } from 'react';
import { useAppStore } from '../stores/appStore';

export function useHotkey() {
  const { hotkey, toggleAssistant, setShowSettings, showSettings, showAssistant, setShowAssistant } = useAppStore();

  const parseHotkey = useCallback((hotkeyStr: string) => {
    const parts = hotkeyStr.split('+').map(p => p.trim().toLowerCase());
    return {
      ctrl: parts.includes('ctrl') || parts.includes('control'),
      shift: parts.includes('shift'),
      alt: parts.includes('alt'),
      meta: parts.includes('meta') || parts.includes('cmd') || parts.includes('command'),
      key: parts.filter(p => !['ctrl', 'control', 'shift', 'alt', 'meta', 'cmd', 'command'].includes(p))[0] || '',
    };
  }, []);

  const matchHotkey = useCallback((e: KeyboardEvent, hotkeyStr: string): boolean => {
    const parsed = parseHotkey(hotkeyStr);
    const key = e.key.toLowerCase();

    if (parsed.ctrl && !(e.ctrlKey || e.metaKey)) return false;
    if (parsed.shift && !e.shiftKey) return false;
    if (parsed.alt && !e.altKey) return false;
    if (parsed.meta && !e.metaKey) return false;

    const targetKey = parsed.key.toLowerCase();
    if (targetKey === 'space') {
      return key === ' ';
    }
    return key === targetKey;
  }, [parseHotkey]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }

      if (e.key === 'Escape') {
        if (showAssistant) {
          setShowAssistant(false);
          return;
        }
        if (showSettings) {
          setShowSettings(false);
          return;
        }
      }

      if (matchHotkey(e, hotkey)) {
        e.preventDefault();
        toggleAssistant();
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [hotkey, toggleAssistant, matchHotkey, showSettings, showAssistant, setShowAssistant, setShowSettings]);
}
