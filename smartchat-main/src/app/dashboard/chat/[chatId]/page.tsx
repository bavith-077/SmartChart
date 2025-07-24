"use client";
import { useEffect, useState, useRef }  from 'react';
import { useParams } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { db } from '@/lib/firebase';
import { doc, onSnapshot, collection, orderBy, query, serverTimestamp, Timestamp, addDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import type { AppUser, Message, Chat, ChatUserMetadata } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Paperclip, Send, Smile, Loader2, Image as ImageIcon, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import ChatMessageBubble from '@/components/dashboard/chat-message-bubble';
import ChatInputArea from '@/components/dashboard/chat-input-area'; // To be created
import Image from 'next/image'; // For Next/Image component

export default function ChatRoomPage() {
  const params = useParams();
  const chatId = params.chatId as string;
  const { user: currentUser, loadingAuth, loadingUserDoc } = useAuth();
  const [chat, setChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingChat, setLoadingChat] = useState(true);
  const [otherUser, setOtherUser] = useState<ChatUserMetadata | null>(null);
  
  useEffect(() => {
    if (!chatId || !currentUser) return;

    setLoadingChat(true);
    const chatDocRef = doc(db, 'chats', chatId);
    const unsubscribeChat = onSnapshot(chatDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const chatData = { id: docSnap.id, ...docSnap.data() } as Chat;
        setChat(chatData);
        
        const otherUserId = chatData.users.find(uid => uid !== currentUser.uid);
        if (otherUserId && chatData.userMetadatas && chatData.userMetadatas[otherUserId]) {
          setOtherUser(chatData.userMetadatas[otherUserId]);
        } else {
          setOtherUser(null); // Handle case where other user metadata might be missing
        }

      } else {
        setChat(null);
        setOtherUser(null);
        // console.error("Chat not found");
      }
    }, (error) => {
      console.error("Error fetching chat details:", error);
      setChat(null);
      setOtherUser(null);
    });

    const messagesColRef = collection(db, 'chats', chatId, 'messages');
    const q = query(messagesColRef, orderBy('timestamp', 'asc'));
    const unsubscribeMessages = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message));
      setMessages(msgs);
      setLoadingChat(false); // Consider chat loaded once messages are initially fetched
    }, (error) => {
      console.error("Error fetching messages:", error);
      setLoadingChat(false);
    });

    return () => {
      unsubscribeChat();
      unsubscribeMessages();
    };
  }, [chatId, currentUser]);

  const getInitials = (name: string | null | undefined) => {
    if (!name) return "?";
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2);
  };

  if (loadingAuth || loadingUserDoc) {
    return <div className="flex h-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (!currentUser) {
     // Should be redirected by layout if not authenticated
    return <div className="flex h-full items-center justify-center p-4 text-destructive"><AlertTriangle className="mr-2"/> Not Authenticated.</div>;
  }
  
  if (loadingChat && !chat) { // Show loader only if chat is still null
    return <div className="flex h-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (!chat) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-center p-8">
         <AlertTriangle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-2xl font-semibold text-foreground">Chat Not Found</h2>
        <p className="text-muted-foreground">The selected chat does not exist or you may not have access.</p>
      </div>
    );
  }
  
  return (
    <div className="flex flex-col h-full bg-background">
      {/* Chat Header */}
      <header className="flex items-center p-4 border-b border-border shadow-sm sticky top-0 bg-background z-10">
        <Avatar className="h-10 w-10 mr-3">
          <AvatarImage src={otherUser?.photoURL ?? undefined} alt={otherUser?.displayName ?? 'User'} data-ai-hint="user avatar"/>
          <AvatarFallback className="bg-secondary text-secondary-foreground">
            {getInitials(otherUser?.displayName)}
          </AvatarFallback>
        </Avatar>
        <div>
          <h2 className="font-semibold text-lg text-foreground">{otherUser?.displayName || 'Chat User'}</h2>
          {/* Could add online status here */}
          {/* <p className="text-xs text-green-500">Online</p> */}
        </div>
      </header>

      {/* Messages Area */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {messages.map(msg => (
            <ChatMessageBubble key={msg.id} message={msg} isCurrentUser={msg.senderId === currentUser.uid} />
          ))}
        </div>
      </ScrollArea>

      {/* Input Area */}
      <ChatInputArea chatId={chatId} currentUser={currentUser} messages={messages} />
    </div>
  );
}

