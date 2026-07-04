'use client';
import { Message } from '../../types';
import { format } from 'date-fns';
import { cn, getDisplayName, getInitials } from '../../lib/utils';

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
}

const statusIcon = (status: string) => {
  switch (status) {
    case 'READ':
      return (
        <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
          <path d="M1 8.5l3 3 7-7" stroke="currentColor" strokeWidth="1.5" fill="none" />
          <path d="M5.5 8.5l3 3 7-7" stroke="currentColor" strokeWidth="1.5" fill="none" />
        </svg>
      );
    case 'DELIVERED':
      return (
        <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="currentColor">
          <path d="M1 8.5l3 3 7-7" stroke="currentColor" strokeWidth="1.5" fill="none" />
        </svg>
      );
    default:
      return (
        <svg className="w-3.5 h-3.5 opacity-50" viewBox="0 0 16 16" fill="currentColor">
          <path d="M2 7l4 4 8-8" stroke="currentColor" strokeWidth="1.5" fill="none" />
        </svg>
      );
  }
};

export const MessageBubble = ({ message, isOwn }: MessageBubbleProps) => {
  const senderName = getDisplayName(
    message.sender?.firstName,
    message.sender?.lastName,
    'Unknown user'
  );

  return (
    <div className={cn('flex gap-3', isOwn ? 'flex-row-reverse' : '')}>
      <div className={cn(
        'h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0',
        isOwn ? 'bg-primary-600' : 'bg-gray-500'
      )}>
        {getInitials(message.sender?.firstName, message.sender?.lastName)}
      </div>
      <div className={cn('max-w-[70%] flex flex-col', isOwn ? 'items-end' : 'items-start')}>
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-xs font-medium text-gray-700">
            {isOwn ? 'You' : senderName}
          </span>
          <span className="text-xs text-gray-400">
            {format(new Date(message.createdAt), 'h:mm a')}
          </span>
        </div>
        <div className={cn(
          'rounded-2xl px-4 py-2 text-sm',
          isOwn
            ? 'bg-primary-600 text-white rounded-tr-sm'
            : 'bg-gray-100 text-gray-900 rounded-tl-sm'
        )}>
          {message.content}
        </div>
        {isOwn && (
          <div className="flex items-center gap-1 mt-0.5 px-1">
            <span className={cn(
              statusIcon(message.status),
              message.status === 'READ' ? 'text-blue-400' : 'text-gray-400'
            )} />
            <span className="text-[10px] text-gray-400">
              {message.status === 'READ' ? 'Read' : message.status === 'DELIVERED' ? 'Delivered' : 'Sent'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
