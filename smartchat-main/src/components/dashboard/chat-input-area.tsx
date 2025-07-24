"use client";
import { useState, useRef, useEffect, type ChangeEvent, type KeyboardEvent } from 'react';
import type { AppUser, Message } from '@/lib/types';
import { db, storage } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp, updateDoc, doc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Paperclip, Send, Loader2, Zap, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { analyzeChatContext, generateReplySuggestions } from '@/ai/flows'; // Assuming these exist
import type { AnalyzeChatContextOutput, GenerateReplySuggestionsOutput } from '@/ai/flows'; // Assuming these exist

interface ChatInputAreaProps {
  chatId: string;
  currentUser: AppUser;
  messages: Message[]; // Pass current messages for context
}

export default function ChatInputArea({ chatId, currentUser, messages }: ChatInputAreaProps) {
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [activeSuggestion, setActiveSuggestion] = useState<string | null>(null);
  const [isGeneratingSuggestions, setIsGeneratingSuggestions] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();

  const MinCharsForAi = 10; // Minimum characters in conversation history to trigger AI

  // Debounce function
  const debounce = <F extends (...args: any[]) => any>(func: F, waitFor: number) => {
    let timeout: ReturnType<typeof setTimeout> | null = null;
  
    const debounced = (...args: Parameters<F>) => {
      if (timeout !== null) {
        clearTimeout(timeout);
        timeout = null;
      }
      timeout = setTimeout(() => func(...args), waitFor);
    };
  
    return debounced as (...args: Parameters<F>) => ReturnType<F>;
  };


  const fetchAiSuggestions = async () => {
    if (messages.length === 0 && inputText.length < MinCharsForAi/2) return; // Don't run for empty chats initially or very short input
    
    setIsGeneratingSuggestions(true);
    setAiError(null);
    try {
      const conversationHistory = messages.map(msg => `${msg.senderId === currentUser.uid ? 'User' : 'Other'}: ${msg.text || '[image]'}`).join('\n');
      
      if (conversationHistory.length < MinCharsForAi && inputText.length < MinCharsForAi/2) {
        setIsGeneratingSuggestions(false);
        return;
      }

      // For simplicity, let's assume the last message from other user is the last message not by current user.
      // And user's last message is the current input text or last sent message by user.
      const lastOtherUserMessage = messages.slice().reverse().find(m => m.senderId !== currentUser.uid)?.text || "";
      const lastUserMessage = inputText || messages.slice().reverse().find(m => m.senderId === currentUser.uid)?.text || "";

      // Call AI functions
      // const contextAnalysis: AnalyzeChatContextOutput = await analyzeChatContext({ conversationHistory });
      // console.log("Chat Context Analysis:", contextAnalysis); // For debugging
      
      const replySuggestions: GenerateReplySuggestionsOutput = await generateReplySuggestions({
        conversationHistory,
        userMessage: lastUserMessage,
        otherUserMessage: lastOtherUserMessage,
      });

      setAiSuggestions(replySuggestions.suggestions || []);
      if (replySuggestions.suggestions && replySuggestions.suggestions.length > 0) {
        setActiveSuggestion(replySuggestions.suggestions[0]);
      } else {
        setActiveSuggestion(null);
      }

    } catch (error: any) {
      console.error("Error fetching AI suggestions:", error);
      setAiError("Could not fetch AI suggestions. " + error.message?.substring(0, 50));
      setAiSuggestions([]);
      setActiveSuggestion(null);
    } finally {
      setIsGeneratingSuggestions(false);
    }
  };
  
  const debouncedFetchAiSuggestions = useRef(debounce(fetchAiSuggestions, 1500)).current;

  useEffect(() => {
    if(inputText.length > 3 || messages.length > 0) { // Trigger on input change or new messages
        debouncedFetchAiSuggestions();
    } else {
        setAiSuggestions([]);
        setActiveSuggestion(null);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputText, messages.length]); // Rerun when inputText or number of messages changes


  const handleSendMessage = async () => {
    if (inputText.trim() === '' || !currentUser) return;
    setIsSending(true);
    const messageText = inputText;
    setInputText(''); // Clear input immediately
    setActiveSuggestion(null); 
    setAiSuggestions([]);

    try {
      const messagesColRef = collection(db, 'chats', chatId, 'messages');
      await addDoc(messagesColRef, {
        senderId: currentUser.uid,
        text: messageText,
        timestamp: serverTimestamp(),
        type: 'text',
      });
      // Update chat's last message and updatedAt
      const chatDocRef = doc(db, 'chats', chatId);
      await updateDoc(chatDocRef, {
        lastMessage: { text: messageText, senderId: currentUser.uid, timestamp: serverTimestamp() },
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error sending message:", error);
      toast({ title: "Send Error", description: "Could not send message.", variant: "destructive" });
      setInputText(messageText); // Restore input if send failed
    } finally {
      setIsSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && currentUser) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast({ title: "Upload Error", description: "File size should be less than 5MB.", variant: "destructive" });
        return;
      }
      setIsUploading(true);
      try {
        const storageRef = ref(storage, `chatMedia/${chatId}/${Date.now()}_${file.name}`);
        const snapshot = await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(snapshot.ref);

        const messagesColRef = collection(db, 'chats', chatId, 'messages');
        await addDoc(messagesColRef, {
          senderId: currentUser.uid,
          imageUrl: downloadURL,
          timestamp: serverTimestamp(),
          type: 'image',
        });
         // Update chat's last message and updatedAt
        const chatDocRef = doc(db, 'chats', chatId);
        await updateDoc(chatDocRef, {
          lastMessage: { text: "[Image]", senderId: currentUser.uid, timestamp: serverTimestamp() },
          updatedAt: serverTimestamp(),
        });
        toast({ title: "Image Sent", description: "Your image has been sent successfully." });
      } catch (error) {
        console.error("Error uploading image:", error);
        toast({ title: "Upload Error", description: "Could not upload image.", variant: "destructive" });
      } finally {
        setIsUploading(false);
        if(fileInputRef.current) fileInputRef.current.value = ""; // Reset file input
      }
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isSending) handleSendMessage();
    }
    if (e.key === 'Tab' && activeSuggestion && inputText === activeSuggestion.substring(0, inputText.length)) {
      e.preventDefault();
      setInputText(activeSuggestion);
      setActiveSuggestion(null);
      setAiSuggestions([]);
    }
  };
  
  const handleSuggestionClick = (suggestion: string) => {
    setInputText(suggestion);
    setActiveSuggestion(null);
    setAiSuggestions([]);
    textareaRef.current?.focus();
  };

  return (
    <div className="p-4 border-t border-border bg-card sticky bottom-0">
      {aiError && (
        <div className="mb-2 text-xs text-destructive flex items-center">
          <AlertCircle className="w-3 h-3 mr-1 shrink-0" /> {aiError}
        </div>
      )}
      {aiSuggestions.length > 0 && !aiError && (
        <div className="mb-2 flex flex-wrap gap-2">
          {aiSuggestions.map((s, i) => (
            <Button
              key={i}
              variant="outline"
              size="sm"
              onClick={() => handleSuggestionClick(s)}
              className="text-xs h-7 px-2 py-1 bg-accent/10 hover:bg-accent/20 border-accent/30 text-accent-foreground/80"
            >
              {s}
            </Button>
          ))}
        </div>
      )}
      <div className="flex items-end space-x-2">
        <Button
            variant="ghost"
            size="icon"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="shrink-0"
            title="Attach image"
          >
            {isUploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Paperclip className="h-5 w-5" />}
        </Button>
        <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />
        
        <div className="relative flex-1">
          <Textarea
            ref={textareaRef}
            placeholder={activeSuggestion && inputText.length > 0 && activeSuggestion.startsWith(inputText) ? ` ` : "Type a message..."}
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              // If user types something different from start of active suggestion, clear it
              if(activeSuggestion && !activeSuggestion.startsWith(e.target.value)){
                setActiveSuggestion(null);
              }
            }}
            onKeyDown={handleKeyDown}
            rows={1}
            className="min-h-[40px] max-h-[120px] pr-12 resize-none text-sm py-2 leading-tight"
          />
          {activeSuggestion && inputText.length > 0 && activeSuggestion.startsWith(inputText) && (
             <div
                className="absolute inset-0 px-3 py-2 text-sm text-muted-foreground pointer-events-none leading-tight whitespace-pre"
                aria-hidden="true"
            >
                <span className="invisible">{inputText}</span>{activeSuggestion.substring(inputText.length)}
            </div>
          )}
        </div>

        <Button 
            onClick={handleSendMessage} 
            disabled={isSending || inputText.trim() === ''} 
            size="icon" 
            className="shrink-0"
            title="Send message"
        >
          {isSending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
        </Button>
        {isGeneratingSuggestions && <Loader2 className="h-5 w-5 animate-spin text-primary absolute right-20 bottom-3.5" />}
      </div>
      <p className="text-xs text-muted-foreground mt-1 text-right">
        {activeSuggestion ? "Press Tab to use suggestion. " : ""}
        Shift+Enter for new line.
      </p>
    </div>
  );
}
