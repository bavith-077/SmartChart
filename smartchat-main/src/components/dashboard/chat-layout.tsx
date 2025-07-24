"use client"

import * as React from "react"
import { ImperativePanelGroupHandle, Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { cn } from "@/lib/utils"
import { ScrollArea } from "@/components/ui/scroll-area"
import { ChatList } from "./chat-list" // To be created
import { useAuth } from "@/contexts/auth-context";

interface ChatLayoutProps {
  defaultLayout: number[] | undefined
  defaultCollapsed?: boolean
  navCollapsedSize: number
  children: React.ReactNode
}

export default function ChatLayout({
  defaultLayout = [265, 0], // Second panel is the main chat window, so it takes remaining space.
  defaultCollapsed = false,
  navCollapsedSize,
  children,
}: ChatLayoutProps) {
  const { user } = useAuth();
  const [isCollapsed, setIsCollapsed] = React.useState(defaultCollapsed)
  const panelGroupRef = React.useRef<ImperativePanelGroupHandle>(null);

  // Calculate the layout. The second panel (main chat content) should take the remaining space.
  // Let's assume the total width is 100 units. If sidebar is 265px, what is that in percentage?
  // This is tricky without knowing parent width. For now, let's use fixed pixel values for the sidebar.
  // The ResizablePanelGroup uses percentages for defaultLayout.
  // Let's make the sidebar take 30% and chat window 70% by default if not collapsed.
  const layout = isCollapsed ? [0, 100] : [30, 70];


  return (
    <PanelGroup
      direction="horizontal"
      onLayout={(sizes: number[]) => {
        // Store layout if needed, e.g., in localStorage
        // document.cookie = `react-resizable-panels:layout=${JSON.stringify(sizes)}`
      }}
      className="h-full w-full items-stretch"
      ref={panelGroupRef}
    >
      <Panel
        defaultSize={layout[0]}
        collapsible={true}
        minSize={15} // min 15%
        maxSize={40} // max 40%
        collapsedSize={navCollapsedSize/16} // approx percentage for 4rem if total is ~1000px
        onCollapse={() => {
          setIsCollapsed(true)
          // document.cookie = `react-resizable-panels:collapsed=${true}`
        }}
        onExpand={() => {
          setIsCollapsed(false)
          // document.cookie = `react-resizable-panels:collapsed=${false}`
        }}
        className={cn(
          "flex flex-col",
          isCollapsed && "min-w-[50px] transition-all duration-300 ease-in-out"
        )}
      >
        {/* This is where the ChatList / UserSearch will go */}
        {user && <ChatList isCollapsed={isCollapsed} currentUser={user}/>}
      </Panel>
      <PanelResizeHandle className="w-px bg-border data-[resize-handle-active]:bg-primary" />
      <Panel defaultSize={layout[1]} minSize={30}>
         <ScrollArea className="h-full">
            {children}
         </ScrollArea>
      </Panel>
    </PanelGroup>
  )
}
