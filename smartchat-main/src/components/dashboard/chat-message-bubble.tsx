"use client";
import type { Message } from '@/lib/types';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import Image from 'next/image'; // For Next/Image

interface ChatMessageBubbleProps {
  message: Message;
  isCurrentUser: boolean;
}

export default function ChatMessageBubble({ message, isCurrentUser }: ChatMessageBubbleProps) {
  const timestamp = message.timestamp && typeof (message.timestamp as any).toDate === 'function' 
    ? (message.timestamp as any).toDate() 
    : new Date(); // Fallback if timestamp is not a Firestore Timestamp

  return (
    <div className={cn("flex items-end space-x-2", isCurrentUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-xs md:max-w-md lg:max-w-lg p-3 rounded-2xl shadow",
          isCurrentUser
            ? "bg-primary text-primary-foreground rounded-br-none"
            : "bg-card text-card-foreground border border-border rounded-bl-none"
        )}
      >
        {message.type === 'text' && message.text && (
          <p className="text-sm whitespace-pre-wrap break-words">{message.text}</p>
        )}
        {message.type === 'image' && message.imageUrl && (
          <Image
            src={message.imageUrl}
            alt="Shared image"
            width={300}
            height={300}
            className="rounded-lg object-cover max-h-[300px] w-auto"
            data-ai-hint="chat image"
          />
        )}
        <p className={cn(
            "text-xs mt-1",
            isCurrentUser ? "text-primary-foreground/70 text-right" : "text-muted-foreground text-left"
          )}>
          {format(timestamp, 'p')}
        </p>
      </div>
    </div>
  );
}
