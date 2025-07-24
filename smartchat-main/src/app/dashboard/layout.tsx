"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { Loader2, MessageSquare, User, LogOut, Settings, Search, Sun, Moon } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme } from "next-themes";
import Image from 'next/image';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, firebaseUser, loadingAuth, loadingUserDoc } = useAuth();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  
  useEffect(() => {
    if (!loadingAuth && !firebaseUser) {
      router.replace('/login');
    }
  }, [firebaseUser, loadingAuth, router]);

  const handleLogout = async () => {
    await signOut(auth);
    router.replace('/login');
  };

  if (loadingAuth || loadingUserDoc) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!firebaseUser) {
     // This should ideally not be reached if useEffect redirect works.
    return null;
  }
  
  const getInitials = (name: string | null | undefined) => {
    if (!name) return "?";
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  return (
    <div className="flex h-screen min-h-screen w-full bg-background text-foreground">
      {/* Sidebar */}
      <aside className="w-20 flex flex-col items-center space-y-6 bg-sidebar text-sidebar-foreground p-4 border-r border-sidebar-border shadow-md">
        <Link href="/dashboard" passHref>
          <div className="p-2 rounded-lg hover:bg-sidebar-accent cursor-pointer" title="Smart Reply Chat">
            {/* Placeholder for App Logo */}
             <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-sidebar-primary-foreground">
              <path d="M4.913 2.658c2.075-.27 4.19-.168 6.29.313a5.968 5.968 0 012.629 1.2c2.432 1.846 3.996 4.724 3.996 7.832 0 3.107-1.564 5.985-3.996 7.832a5.969 5.969 0 01-2.629 1.2c-2.1.48-4.215.582-6.29.313a5.968 5.968 0 01-2.629-1.2C.784 17.658-.78 14.78-.78 11.672s1.564-5.985 3.996-7.832a5.969 5.969 0 011.7-1.182zM18.97 6.816a.75.75 0 00-1.06-1.06L12 11.44l-5.91-5.684a.75.75 0 00-1.061 1.06L10.939 12l-5.91 5.684a.75.75 0 101.06 1.06L12 12.56l5.91 5.684a.75.75 0 001.06-1.06L13.061 12l5.91-5.184z" />
            </svg>
          </div>
        </Link>
        
        <nav className="flex flex-col items-center space-y-4 flex-grow">
          <Link href="/dashboard" passHref>
            <Button variant="ghost" size="icon" className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground w-12 h-12" title="Chats">
              <MessageSquare size={24} />
            </Button>
          </Link>
          {/* <Link href="/dashboard/search" passHref> // User search will be integrated into chat list/sidebar component
            <Button variant="ghost" size="icon" className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground w-12 h-12" title="Search Users">
              <Search size={24} />
            </Button>
          </Link> */}
          <Link href="/dashboard/profile" passHref>
            <Button variant="ghost" size="icon" className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground w-12 h-12" title="Profile">
              <User size={24} />
            </Button>
          </Link>
        </nav>

        <div className="flex flex-col items-center space-y-4">
           {mounted && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground w-12 h-12"
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? <Sun size={24} /> : <Moon size={24} />}
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="w-12 h-12 rounded-full">
                <Avatar className="h-10 w-10 border-2 border-sidebar-accent">
                  <AvatarImage src={user?.photoURL ?? undefined} alt={user?.displayName ?? 'User'} data-ai-hint="profile avatar" />
                  <AvatarFallback className="bg-sidebar-accent text-sidebar-accent-foreground">
                    {getInitials(user?.displayName)}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>{user?.displayName ?? user?.email}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/dashboard/profile">
                  <User className="mr-2 h-4 w-4" />
                  <span>Profile</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {children}
      </main>
    </div>
  );
}
