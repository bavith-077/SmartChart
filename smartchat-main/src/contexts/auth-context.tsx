"use client";
import type { User as FirebaseUser } from 'firebase/auth';
import { onAuthStateChanged } from 'firebase/auth';
import type { ReactNode } from 'react';
import { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '@/lib/firebase';
import type { DocumentData } from 'firebase/firestore';
import { doc, onSnapshot } from 'firebase/firestore';
import type { AppUser } from '@/lib/types';

interface AuthContextType {
  user: AppUser | null;
  firebaseUser: FirebaseUser | null;
  loadingAuth: boolean;
  loadingUserDoc: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [loadingUserDoc, setLoadingUserDoc] = useState(true);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      setLoadingAuth(false);
      if (!fbUser) {
        setUser(null);
        setLoadingUserDoc(false);
      }
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (firebaseUser) {
      setLoadingUserDoc(true);
      const userDocRef = doc(db, 'users', firebaseUser.uid);
      const unsubscribeUserDoc = onSnapshot(userDocRef, (docSnap) => {
        if (docSnap.exists()) {
          setUser({ uid: docSnap.id, ...docSnap.data() } as AppUser);
        } else {
          // User document might not exist yet, e.g. during registration
          setUser(null); 
        }
        setLoadingUserDoc(false);
      }, (error) => {
        console.error("Error fetching user document:", error);
        setUser(null);
        setLoadingUserDoc(false);
      });
      return () => unsubscribeUserDoc();
    } else {
      setUser(null);
      setLoadingUserDoc(false);
    }
  }, [firebaseUser]);


  const value = { user, firebaseUser, loadingAuth, loadingUserDoc };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
