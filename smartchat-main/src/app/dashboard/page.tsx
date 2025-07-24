"use client";
import ChatLayout from "@/components/dashboard/chat-layout";

export default function DashboardPage() {
  return (
    <ChatLayout
      defaultLayout={undefined} // Or some default view, like user list expanded
      navCollapsedSize={8}
    >
      <div className="h-full flex flex-col items-center justify-center text-center p-8">
        <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-messages-square text-muted-foreground opacity-50 mb-6">
          <path d="M14 9a2 2 0 0 1-2-2V3c0-1.1.9-2 2-2h6a2 2 0 0 1 2 2v4c0 1.1-.9 2-2 2h-4Z"/>
          <path d="M8 15a2 2 0 0 1-2-2V7c0-1.1.9-2 2-2h6a2 2 0 0 1 2 2v2"/>
          <path d="M20 17v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2"/>
        </svg>
        <h1 className="text-3xl font-semibold text-foreground">Welcome to Smart Reply Chat</h1>
        <p className="mt-2 text-lg text-muted-foreground">
          Select a conversation from the sidebar to start chatting, or find new users to connect with.
        </p>
        <p className="mt-4 text-sm text-muted-foreground">
          AI-powered suggestions will help you craft the perfect reply!
        </p>
      </div>
    </ChatLayout>
  );
}
