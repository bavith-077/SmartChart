"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, getDocs, orderBy, limit, doc, getDoc, setDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { AppUser, Chat, ChatUserMetadata } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Search, UserPlus, MessageSquareText, Loader2, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';


interface ChatListProps {
  isCollapsed: boolean;
  currentUser: AppUser;
}

export function ChatList({ isCollapsed, currentUser }: ChatListProps) {
  const [chats, setChats] = useState<Chat[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<AppUser[]>([]);
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const activeChatId = params?.chatId;


  useEffect(() => {
    if (!currentUser?.uid) return;
    setLoadingChats(true);
    const chatsRef = collection(db, 'chats');
    const q = query(
      chatsRef,
      where('users', 'array-contains', currentUser.uid),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const userChats = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Chat));
      setChats(userChats);
      setLoadingChats(false);
    }, (error) => {
      console.error("Error fetching chats:", error);
      toast({ title: "Error", description: "Could not load chats.", variant: "destructive" });
      setLoadingChats(false);
    });

    return () => unsubscribe();
  }, [currentUser?.uid, toast]);

  const handleSearch = async (term: string) => {
    setSearchTerm(term);
    if (term.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    setLoadingSearch(true);
    try {
      const usersRef = collection(db, 'users');
      // Simple search by displayName. For more complex search, use a search service like Algolia.
      const q = query(usersRef, where('displayName', '>=', term), where('displayName', '<=', term + '\uf8ff'), limit(10));
      const querySnapshot = await getDocs(q);
      const results = querySnapshot.docs
        .map(doc => ({ uid: doc.id, ...doc.data() } as AppUser))
        .filter(user => user.uid !== currentUser.uid); // Exclude current user
      setSearchResults(results);
    } catch (error) {
      console.error("Error searching users:", error);
      toast({ title: "Search Error", description: "Could not perform search.", variant: "destructive" });
    } finally {
      setLoadingSearch(false);
    }
  };

  const getChatId = (uid1: string, uid2: string) => {
    return uid1 < uid2 ? `${uid1}_${uid2}` : `${uid2}_${uid1}`;
  }

  const handleSelectUser = async (selectedUser: AppUser) => {
    if (!currentUser?.uid || !currentUser.displayName || !selectedUser.displayName ) {
      toast({ title: "Error", description: "User information is incomplete.", variant: "destructive" });
      return;
    }
  
    const chatId = getChatId(currentUser.uid, selectedUser.uid);
    const chatDocRef = doc(db, 'chats', chatId);
  
    try {
      const chatDoc = await getDoc(chatDocRef);
      if (!chatDoc.exists()) {
        // Create metadata for both users
        const currentUserMetadata: ChatUserMetadata = {
          displayName: currentUser.displayName,
          photoURL: currentUser.photoURL || null,
        };
        const selectedUserMetadata: ChatUserMetadata = {
          displayName: selectedUser.displayName,
          photoURL: selectedUser.photoURL || null,
        };
        
        await setDoc(chatDocRef, {
          users: [currentUser.uid, selectedUser.uid],
          userMetadatas: {
            [currentUser.uid]: currentUserMetadata,
            [selectedUser.uid]: selectedUserMetadata,
          },
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        // Ensure metadata is up-to-date if chat already exists
        // This could be useful if a user changes their display name or photo
        const updates:any = {};
        if (chatDoc.data()?.userMetadatas?.[currentUser.uid]?.displayName !== currentUser.displayName ||
            chatDoc.data()?.userMetadatas?.[currentUser.uid]?.photoURL !== currentUser.photoURL) {
            updates[`userMetadatas.${currentUser.uid}.displayName`] = currentUser.displayName;
            updates[`userMetadatas.${currentUser.uid}.photoURL`] = currentUser.photoURL;
        }
        if (chatDoc.data()?.userMetadatas?.[selectedUser.uid]?.displayName !== selectedUser.displayName ||
            chatDoc.data()?.userMetadatas?.[selectedUser.uid]?.photoURL !== selectedUser.photoURL) {
            updates[`userMetadatas.${selectedUser.uid}.displayName`] = selectedUser.displayName;
            updates[`userMetadatas.${selectedUser.uid}.photoURL`] = selectedUser.photoURL;
        }
        if(Object.keys(updates).length > 0) {
            await updateDoc(chatDocRef, updates);
        }
      }
      router.push(`/dashboard/chat/${chatId}`);
      setSearchTerm(''); // Clear search
      setSearchResults([]);
    } catch (error) {
      console.error("Error creating or navigating to chat:", error);
      toast({ title: "Chat Error", description: "Could not start chat.", variant: "destructive" });
    }
  };
  
  const getInitials = (name: string | null | undefined) => {
    if (!name) return "?";
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2);
  };

  const getOtherUser = (chat: Chat): ChatUserMetadata | null => {
    const otherUserId = chat.users.find(uid => uid !== currentUser.uid);
    if (!otherUserId || !chat.userMetadatas || !chat.userMetadatas[otherUserId]) return null;
    return chat.userMetadatas[otherUserId];
  };


  if (isCollapsed) {
    return (
      <div className="flex flex-col items-center space-y-2 p-2 bg-card h-full">
        <Button variant="ghost" size="icon" onClick={() => handleSearch('')} title="Search users">
          <Search className="h-5 w-5" />
        </Button>
        {chats.slice(0, 5).map(chat => {
          const otherUser = getOtherUser(chat);
          return (
            <Link key={chat.id} href={`/dashboard/chat/${chat.id}`} passHref>
              <Avatar className={cn("h-10 w-10 cursor-pointer", activeChatId === chat.id && "ring-2 ring-primary ring-offset-2 ring-offset-background")} title={otherUser?.displayName ?? 'Chat'}>
                <AvatarImage src={otherUser?.photoURL ?? undefined} alt={otherUser?.displayName ?? ''} data-ai-hint="user avatar" />
                <AvatarFallback className="bg-muted text-muted-foreground">
                  {getInitials(otherUser?.displayName)}
                </AvatarFallback>
              </Avatar>
            </Link>
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-card text-card-foreground border-r border-border">
      <div className="p-4 space-y-3">
        <h2 className="text-2xl font-semibold flex items-center">
          <MessageSquareText className="mr-2 h-7 w-7 text-primary" /> Chats
        </h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search users or chats..."
            className="pl-10"
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
      </div>
      
      <ScrollArea className="flex-1">
        <div className="p-4 pt-0">
        {searchTerm && (
          <Card className="mb-4 shadow-sm">
            <CardContent className="p-3">
              <h3 className="text-sm font-medium text-muted-foreground mb-2 px-1">Search Results</h3>
              {loadingSearch && <div className="flex justify-center p-2"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>}
              {!loadingSearch && searchResults.length === 0 && searchTerm.length > 1 && (
                <p className="text-sm text-muted-foreground p-2 text-center">No users found.</p>
              )}
              {searchResults.map(user => (
                <div
                  key={user.uid}
                  onClick={() => handleSelectUser(user)}
                  className="flex items-center space-x-3 p-2 rounded-lg hover:bg-accent hover:text-accent-foreground cursor-pointer transition-colors"
                >
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={user.photoURL ?? undefined} alt={user.displayName ?? ''} data-ai-hint="user avatar" />
                    <AvatarFallback className="bg-muted text-muted-foreground">{getInitials(user.displayName)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{user.displayName}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                  </div>
                  <Button variant="ghost" size="sm" className="text-primary">
                    <UserPlus className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {loadingChats && !searchTerm && (
          <div className="flex flex-col items-center justify-center h-40">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
            <p className="text-muted-foreground">Loading chats...</p>
          </div>
        )}

        {!loadingChats && chats.length === 0 && !searchTerm && (
           <div className="flex flex-col items-center justify-center h-40 text-center p-4">
             <Users className="h-12 w-12 text-muted-foreground opacity-50 mb-3" />
             <p className="text-muted-foreground">No active conversations.</p>
             <p className="text-sm text-muted-foreground">Search for users to start chatting!</p>
           </div>
        )}

        {chats.map(chat => {
          const otherUser = getOtherUser(chat);
          if (!otherUser && !searchTerm) return null; // Don't render if other user info is missing, unless searching
          if (searchTerm && !(otherUser?.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) || chat.lastMessage?.text?.toLowerCase().includes(searchTerm.toLowerCase()))){
            return null; // Filter chats based on search term
          }

          return (
            <Link key={chat.id} href={`/dashboard/chat/${chat.id}`} passHref>
              <div
                className={cn(
                  "flex items-center space-x-3 p-3 rounded-lg hover:bg-accent hover:text-accent-foreground cursor-pointer transition-colors mb-1",
                  activeChatId === chat.id && "bg-accent text-accent-foreground"
                )}
              >
                <Avatar className="h-12 w-12">
                   <AvatarImage src={otherUser?.photoURL ?? undefined} alt={otherUser?.displayName ?? ''} data-ai-hint="user avatar chatlist"/>
                   <AvatarFallback className="bg-muted text-muted-foreground text-lg">{getInitials(otherUser?.displayName)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{otherUser?.displayName ?? "Unknown User"}</p>
                  <p className={cn("text-sm truncate", chat.lastMessage?.senderId === currentUser.uid ? "text-muted-foreground" : "text-foreground/80")}>
                    {chat.lastMessage?.senderId === currentUser.uid && "You: "}
                    {chat.lastMessage?.text || "No messages yet"}
                  </p>
                </div>
                {/* Timestamp can be added here */}
              </div>
            </Link>
          );
        })}
        </div>
      </ScrollArea>
    </div>
  );
}
