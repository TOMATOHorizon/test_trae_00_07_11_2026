import { memo } from 'react';
import type { FeishuMessage } from '@/lib/types';
import { cn } from '@/lib/utils';
import { formatRelative, formatTime, truncate } from '@/lib/api';

interface Props {
  message: FeishuMessage;
  inWindow: boolean;
  selected: boolean;
  onSelect: (seq: number) => void;
}

const TYPE_TAG_COLOR: Record<FeishuMessage['messageType'], string> = {
  text: 'border-ink-600 text-ink-300',
  image: 'border-amber-500/40 text-amber-400',
  post: 'border-info-500/40 text-info-400',
  file: 'border-phosphor-500/40 text-phosphor-400',
  other: 'border-ink-600 text-ink-400',
};

/** 将 ``` 包裹的代码块单独渲染 */
function renderBody(content: string): JSX.Element[] {
  const parts = content.split(/```/);
  return parts.map((part, i) => {
    if (i % 2 === 1) {
      return (
        <pre
          key={i}
          className="font-mono text-xs bg-ink-950/60 border border-ink-700/50 rounded-sm p-2 my-1 overflow-x-auto text-ink-200"
        >
          {part.replace(/^\w*\n/, '').trim()}
        </pre>
      );
    }
    return (
      <span key={i} className="whitespace-pre-wrap">
        {part}
      </span>
    );
  });
}

function MessageCardInner({ message, inWindow, selected, onSelect }: Props) {
  return (
    <div
      onClick={() => onSelect(message.seq)}
      className={cn(
        'group relative flex gap-3 rounded-sm border bg-ink-900/60 px-3 py-2 cursor-pointer transition-all duration-150',
        'border-ink-700/50 hover:border-ink-500',
        inWindow && 'bg-phosphor-500/[0.04] border-phosphor-700/40',
        selected && 'border-phosphor-500 bg-phosphor-500/[0.07] shadow-phosphor',
      )}
    >
      {/* 左侧序号竖条 */}
      <div
        className={cn(
          'flex-shrink-0 w-9 flex flex-col items-center font-mono text-xs pt-0.5',
          inWindow ? 'text-phosphor-400' : 'text-ink-400',
        )}
      >
        <span className="font-semibold">#{String(message.seq).padStart(3, '0')}</span>
        <div
          className={cn(
            'w-px flex-1 mt-1',
            inWindow ? 'bg-phosphor-500/40' : 'bg-ink-700',
          )}
        />
      </div>

      {/* 主体 */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <span className="font-sans font-medium text-ink-100 text-sm">
            {message.senderName}
          </span>
          {message.chatType === 'group' ? (
            <span className="tag border-info-500/40 text-info-400">
              GROUP · {truncate(message.chatName, 12)}
            </span>
          ) : (
            <span className="tag border-ink-600 text-ink-400">P2P</span>
          )}
          <span className={cn('tag', TYPE_TAG_COLOR[message.messageType])}>
            {message.messageType}
          </span>
          <span
            className="ml-auto font-mono text-xs text-ink-400"
            title={formatTime(message.receivedAt)}
          >
            {formatRelative(message.receivedAt)}
          </span>
        </div>
        <div className="font-sans text-sm text-ink-200 line-clamp-3 break-words">
          {renderBody(message.content)}
        </div>
      </div>
    </div>
  );
}

const MessageCard = memo(MessageCardInner);
export default MessageCard;
