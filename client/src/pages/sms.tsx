import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  MessageSquare,
  ArrowUpRight,
  ArrowDownLeft,
} from "lucide-react";
import type { Sms } from "@shared/schema";

export default function SmsHistory() {
  const { data: messages, isLoading } = useQuery<Sms[]>({
    queryKey: ["/api/sms"],
  });

  const formatTime = (date: Date | null) => {
    if (!date) return "";
    return new Date(date).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">SMS History</h1>
          <p className="text-sm text-muted-foreground">Conversation with Patty</p>
        </div>
        <div className="max-w-2xl mx-auto space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className={`flex ${i % 2 === 0 ? "justify-end" : "justify-start"}`}
            >
              <Skeleton className="h-16 w-64 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-sms-title">SMS History</h1>
        <p className="text-sm text-muted-foreground">
          {messages?.length ?? 0} messages with Patty
        </p>
      </div>

      <div className="max-w-2xl mx-auto">
        {messages && messages.length > 0 ? (
          <ScrollArea className="h-[calc(100vh-200px)]">
            <div className="space-y-4 pr-4">
              {messages.map((msg) => {
                const isInbound = msg.direction === "inbound";
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isInbound ? "justify-start" : "justify-end"}`}
                    data-testid={`sms-message-${msg.id}`}
                  >
                    <div
                      className={`max-w-[80%] ${
                        isInbound
                          ? "bg-muted rounded-tl-sm"
                          : "bg-primary text-primary-foreground rounded-tr-sm"
                      } rounded-lg p-3`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        {isInbound ? (
                          <ArrowDownLeft className="h-3 w-3 opacity-70" />
                        ) : (
                          <ArrowUpRight className="h-3 w-3 opacity-70" />
                        )}
                        <span
                          className={`text-xs font-medium ${
                            isInbound ? "text-muted-foreground" : "opacity-80"
                          }`}
                        >
                          {isInbound ? "Patty" : "Assistant"}
                        </span>
                        <span
                          className={`text-xs ${
                            isInbound ? "text-muted-foreground" : "opacity-70"
                          }`}
                        >
                          {formatTime(msg.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm whitespace-pre-wrap">{msg.body}</p>
                      {msg.intent && (
                        <Badge
                          variant="outline"
                          className={`mt-2 text-xs ${
                            isInbound ? "" : "border-primary-foreground/30 text-primary-foreground/80"
                          }`}
                        >
                          {msg.intent}
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        ) : (
          <Card>
            <CardContent className="p-12 text-center">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-lg font-medium">No messages yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                SMS conversation history will appear here
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
