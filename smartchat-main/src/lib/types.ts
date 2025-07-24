import type { Timestamp,FieldValue } from 'firebase/firestore';

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  createdAt?: Timestamp | FieldValue;
  lastSeen?: Timestamp | FieldValue;
}

export interface Message {
  id: string;
  senderId: string;
  text?: string;
  imageUrl?: string;
  timestamp: Timestamp | FieldValue;
  type: 'text' | 'image';
  // suggestionsUsed?: string[]; // Optional: To store AI suggestions if used
  // analysis?: any; // Optional: To store AI chat analysis results
}

export interface ChatUserMetadata {
  displayName: string | null;
  photoURL: string | null;
}
export interface Chat {
  id: string;
  users: string[]; // Array of UIDs
  userMetadatas: {
    [uid: string]: ChatUserMetadata;
  };
  lastMessage?: {
    text?: string;
    senderId: string;
    timestamp: Timestamp | FieldValue;
  };
  createdAt: Timestamp | FieldValue;
  updatedAt: Timestamp | FieldValue;
}
