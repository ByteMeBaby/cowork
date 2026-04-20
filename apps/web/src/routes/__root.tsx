/// <reference types="vite/client" />
import {
  HeadContent,
  Link,
  Scripts,
  createRootRoute,
} from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { useState } from "react";
import appCss from "~/styles/app.css?url";
import { ChatPanelProvider } from "~/features/chat/chat-panel-context";
import { ChatPanel } from "~/features/chat/components/chat-panel";
import { ChatToggleButton } from "~/features/chat/components/chat-toggle-button";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      { title: "co-work" },
      { name: "description", content: "A co-work application" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap",
      },
    ],
  }),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient()); // eslint-disable-line react/hook-use-state -- no setter needed

  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body className="flex h-screen flex-col overflow-hidden bg-background text-foreground antialiased">
        <QueryClientProvider client={queryClient}>
          <ChatPanelProvider>
            <header className="border-b border-border bg-card/60 px-6 backdrop-blur-sm shrink-0">
              <nav className="flex h-12 items-center gap-1 text-sm">
                <div className="mr-4 flex items-center gap-2">
                  <span
                    aria-hidden
                    className="inline-block h-2 w-2 rounded-full bg-primary shadow-[0_0_12px_var(--primary)]"
                  />
                  <span className="font-semibold tracking-tight">co-work</span>
                </div>
                <Link
                  to="/"
                  className="rounded-md px-3 py-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  activeProps={{
                    className: "bg-accent text-foreground font-medium",
                  }}
                  activeOptions={{ exact: true }}
                >
                  Home
                </Link>
                <Link
                  to="/antenna-patterns"
                  className="rounded-md px-3 py-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  activeProps={{
                    className: "bg-accent text-foreground font-medium",
                  }}
                >
                  Antenna Patterns
                </Link>
              </nav>
            </header>
            <div className="flex flex-1 overflow-hidden">
              <main className="bg-background flex-1 overflow-y-auto">
                {children}
              </main>
              <ChatPanel />
            </div>
            <ChatToggleButton />
          </ChatPanelProvider>
          {import.meta.env.DEV && (
            <TanStackRouterDevtools position="bottom-left" />
          )}
        </QueryClientProvider>
        <Scripts />
      </body>
    </html>
  );
}
