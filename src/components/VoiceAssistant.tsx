import { useEffect, useRef, useState } from 'react';
import { X, Minus } from 'lucide-react';
import { useAppStore } from '../stores/appStore';

export default function VoiceAssistant() {
  const { showAssistant, setShowAssistant, setShowApiKeyModal, hasApiKey } = useAppStore();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [minimized, setMinimized] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ dragging: boolean; startX: number; startY: number; startPosX: number; startPosY: number }>({
    dragging: false, startX: 0, startY: 0, startPosX: 0, startPosY: 0
  });

  useEffect(() => {
    if (showAssistant && iframeRef.current) {
      iframeRef.current.src = '/assistant.html';
    }
  }, [showAssistant]);

  useEffect(() => {
    setMinimized(false);
  }, [showAssistant]);

  const handleMouseDown = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      startPosX: position.x,
      startPosY: position.y,
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!dragRef.current.dragging) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      setPosition({
        x: dragRef.current.startPosX + dx,
        y: dragRef.current.startPosY + dy,
      });
    };
    const handleMouseUp = () => {
      dragRef.current.dragging = false;
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  if (!showAssistant) return null;

  if (!hasApiKey) {
    return (
      <div className="fixed bottom-24 right-6 z-50 w-96 p-6 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-amber-500/30 shadow-2xl shadow-amber-500/10 animate-in slide-in-from-bottom-8 zoom-in-95 duration-300">
        <p className="text-amber-400 text-center mb-4">请先配置 API Key</p>
        <button
          onClick={() => {
            setShowAssistant(false);
            setShowApiKeyModal(true);
          }}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-medium hover:shadow-lg transition-all"
        >
          配置 API Key
        </button>
      </div>
    );
  }

  return (
    <div
      className={`fixed z-50 transition-all duration-300 ${minimized ? 'scale-0 opacity-0 pointer-events-none' : ''}`}
      style={{
        bottom: 24,
        right: 24,
        transform: `translate(${-position.x}px, ${-position.y}px)`,
      }}
    >
      <div
        className="w-[420px] h-[580px] max-h-[80vh] rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-cyan-500/30 shadow-2xl shadow-cyan-500/10 flex flex-col overflow-hidden animate-in slide-in-from-bottom-8 zoom-in-95 duration-300"
        style={{
          transformOrigin: 'bottom right',
        }}
      >
        <div
          className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-slate-800/80 to-slate-900/80 border-b border-slate-700/50 cursor-move select-none"
          onMouseDown={handleMouseDown}
        >
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-sm font-medium text-white">Voice AI Assistant</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setMinimized(true)}
              className="p-1.5 rounded-lg hover:bg-slate-700/50 text-slate-400 hover:text-white transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowAssistant(false)}
              className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <iframe
          ref={iframeRef}
          className="flex-1 w-full bg-transparent"
          title="Voice AI Assistant"
          sandbox="allow-scripts allow-same-origin allow-media"
          allow="microphone"
        />
      </div>
    </div>
  );
}
