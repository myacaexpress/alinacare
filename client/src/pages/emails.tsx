import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Mail,
  Search,
  AlertTriangle,
  Clock,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import type { Email } from "@shared/schema";

export default function Emails() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);

  const { data: emails, isLoading } = useQuery<Email[]>({
    queryKey: ["/api/emails"],
  });

  const filteredEmails = emails?.filter((email) => {
    const matchesSearch =
      search === "" ||
      email.subject?.toLowerCase().includes(search.toLowerCase()) ||
      email.fromName?.toLowerCase().includes(search.toLowerCase()) ||
      email.fromEmail?.toLowerCase().includes(search.toLowerCase()) ||
      email.aiSummary?.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" ||
      (filter === "high" && email.aiUrgency === "high") ||
      (filter === "relevant" && email.isRelevant);

    return matchesSearch && matchesFilter;
  });

  const urgencyIcon = (urgency: string | null) => {
    switch (urgency) {
      case "high":
        return <AlertTriangle className="h-3 w-3 text-destructive" />;
      case "medium":
        return <Clock className="h-3 w-3 text-yellow-500" />;
      default:
        return <CheckCircle2 className="h-3 w-3 text-green-500" />;
    }
  };

  const urgencyBadge = (urgency: string | null) => {
    switch (urgency) {
      case "high":
        return <Badge variant="destructive">High</Badge>;
      case "medium":
        return <Badge variant="secondary">Medium</Badge>;
      default:
        return <Badge variant="outline">Low</Badge>;
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-semibold">Emails</h1>
            <p className="text-sm text-muted-foreground">
              Monitored care-related emails
            </p>
          </div>
        </div>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Skeleton className="h-4 w-4 mt-1" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-emails-title">Emails</h1>
          <p className="text-sm text-muted-foreground">
            {emails?.length ?? 0} emails monitored
          </p>
        </div>
      </div>

      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search emails..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-email-search"
          />
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-[150px]" data-testid="select-email-filter">
            <SelectValue placeholder="Filter" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Emails</SelectItem>
            <SelectItem value="high">High Priority</SelectItem>
            <SelectItem value="relevant">Relevant Only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        {filteredEmails && filteredEmails.length > 0 ? (
          filteredEmails.map((email) => (
            <Card
              key={email.id}
              className="hover-elevate cursor-pointer"
              onClick={() => setSelectedEmail(email)}
              data-testid={`email-row-${email.id}`}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-1">
                    {urgencyIcon(email.aiUrgency)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">
                        {email.fromName || email.fromEmail || "Unknown"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDate(email.date)}
                      </span>
                      {email.aiCategory && (
                        <Badge variant="outline" className="text-xs">
                          {email.aiCategory}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm font-medium mt-1 truncate">
                      {email.subject}
                    </p>
                    {email.aiSummary && (
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {email.aiSummary}
                      </p>
                    )}
                  </div>
                  {email.smsSent && (
                    <Badge variant="secondary" className="text-xs flex-shrink-0">
                      SMS Sent
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="p-12 text-center">
              <Mail className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-lg font-medium">No emails found</p>
              <p className="text-sm text-muted-foreground mt-1">
                {search || filter !== "all"
                  ? "Try adjusting your search or filters"
                  : "Connect Gmail to start monitoring care emails"}
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={!!selectedEmail} onOpenChange={() => setSelectedEmail(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 flex-wrap">
              {selectedEmail?.subject}
              {selectedEmail?.aiUrgency && urgencyBadge(selectedEmail.aiUrgency)}
            </DialogTitle>
          </DialogHeader>
          {selectedEmail && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 text-sm flex-wrap">
                <div>
                  <span className="text-muted-foreground">From: </span>
                  <span className="font-medium">
                    {selectedEmail.fromName || selectedEmail.fromEmail}
                  </span>
                  {selectedEmail.fromName && selectedEmail.fromEmail && (
                    <span className="text-muted-foreground ml-1">
                      &lt;{selectedEmail.fromEmail}&gt;
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-muted-foreground">Date: </span>
                  <span>{formatDate(selectedEmail.date)}</span>
                </div>
              </div>

              {selectedEmail.aiSummary && (
                <Card className="bg-muted/50">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">AI Summary</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm">{selectedEmail.aiSummary}</p>
                    <div className="flex items-center gap-2 mt-3 flex-wrap">
                      {selectedEmail.aiCategory && (
                        <Badge variant="outline">{selectedEmail.aiCategory}</Badge>
                      )}
                      {selectedEmail.aiUrgency && (
                        <Badge
                          variant={
                            selectedEmail.aiUrgency === "high"
                              ? "destructive"
                              : "secondary"
                          }
                        >
                          {selectedEmail.aiUrgency} priority
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              <div>
                <h4 className="text-sm font-medium mb-2">Email Content</h4>
                <div className="bg-muted/30 rounded-md p-4 text-sm whitespace-pre-wrap max-h-[300px] overflow-y-auto">
                  {selectedEmail.body || selectedEmail.snippet || "No content available"}
                </div>
              </div>

              <div className="text-xs text-muted-foreground font-mono">
                Thread ID: {selectedEmail.threadId}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
