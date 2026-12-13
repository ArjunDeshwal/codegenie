import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "@/trpc/routers/_app";
import type { FragmentSummary } from "@/lib/workspace";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { MessageCard } from "./message-card";
import { MessageForm } from "./message-form";
import { GenerationCard } from "./generation-card";

type Output = inferRouterOutputs<AppRouter>;

interface MessagesContainerProps {
  projectId: string;
  activeFragment: FragmentSummary | null;
  setActiveFragment: (fragment: FragmentSummary | null) => void;
  messages: Output["messages"]["getMany"]["items"];
  activeGeneration: Output["generations"]["getLatest"];
  loadOlder?: () => void;
  loadingOlder: boolean;
}

const MessagesContainer = ({
  activeFragment, projectId, setActiveFragment, messages, activeGeneration, loadOlder, loadingOlder,
}: MessagesContainerProps) => {
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-background">
      <Conversation className="min-h-0">
        <ConversationContent className="gap-6 px-4 py-6">
          {loadOlder && (
            <button className="text-xs text-primary" disabled={loadingOlder} onClick={loadOlder}>
              {loadingOlder ? "Loading…" : "Load older messages"}
            </button>
          )}
          {messages.map((message) => (
            <div key={message.id} className="contents">
              <MessageCard
                content={message.content}
                role={message.role}
                fragment={message.fragment}
                createdAt={message.createdAt}
                isActiveFragment={activeFragment?.id === message.fragment?.id}
                onFragmentClick={() => setActiveFragment(message.fragment)}
                type={message.type}
              />
              {message.promptGeneration && message.promptGeneration.id !== activeGeneration?.id && (
                <GenerationCard generation={message.promptGeneration} projectId={projectId} />
              )}
            </div>
          ))}
          {activeGeneration && <GenerationCard generation={activeGeneration} projectId={projectId} />}
        </ConversationContent>
        <ConversationScrollButton className="bottom-2 size-8" />
      </Conversation>

      <div className="relative px-3 pb-3 pt-1">
        <div className="pointer-events-none absolute -top-8 inset-x-0 h-8 bg-gradient-to-b from-transparent to-background" />
        <MessageForm projectId={projectId} disabled={Boolean(activeGeneration)} />
      </div>
    </div>
  );
};

export { MessagesContainer };
