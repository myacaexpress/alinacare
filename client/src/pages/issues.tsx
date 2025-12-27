import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { queryClient, apiRequest } from "@/lib/queryClient";
import {
  AlertCircle,
  Plus,
  Clock,
  CheckCircle2,
  Hourglass,
} from "lucide-react";
import type { Issue } from "@shared/schema";

const issueFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  category: z.string().optional(),
  status: z.enum(["open", "waiting", "resolved"]).default("open"),
  aiNotes: z.string().optional(),
});

type IssueFormValues = z.infer<typeof issueFormSchema>;

export default function Issues() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingIssue, setEditingIssue] = useState<Issue | null>(null);
  const { toast } = useToast();

  const { data: issues, isLoading } = useQuery<Issue[]>({
    queryKey: ["/api/issues"],
  });

  const form = useForm<IssueFormValues>({
    resolver: zodResolver(issueFormSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "",
      status: "open",
      aiNotes: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: IssueFormValues) => {
      return apiRequest("POST", "/api/issues", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/issues"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setDialogOpen(false);
      form.reset();
      toast({ title: "Issue created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create issue", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: IssueFormValues & { id: number }) => {
      return apiRequest("PATCH", `/api/issues/${data.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/issues"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setDialogOpen(false);
      setEditingIssue(null);
      form.reset();
      toast({ title: "Issue updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update issue", variant: "destructive" });
    },
  });

  const handleSubmit = (data: IssueFormValues) => {
    if (editingIssue) {
      updateMutation.mutate({ ...data, id: editingIssue.id });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (issue: Issue) => {
    setEditingIssue(issue);
    form.reset({
      title: issue.title,
      description: issue.description || "",
      category: issue.category || "",
      status: (issue.status as "open" | "waiting" | "resolved") || "open",
      aiNotes: issue.aiNotes || "",
    });
    setDialogOpen(true);
  };

  const handleOpenChange = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setEditingIssue(null);
      form.reset();
    }
  };

  const openIssues = issues?.filter((i) => i.status === "open") || [];
  const waitingIssues = issues?.filter((i) => i.status === "waiting") || [];
  const resolvedIssues = issues?.filter((i) => i.status === "resolved") || [];

  const statusIcon = (status: string | null) => {
    switch (status) {
      case "open":
        return <AlertCircle className="h-4 w-4 text-destructive" />;
      case "waiting":
        return <Hourglass className="h-4 w-4 text-yellow-500" />;
      case "resolved":
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const formatDate = (date: Date | null) => {
    if (!date) return "";
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const IssueCard = ({ issue }: { issue: Issue }) => (
    <Card
      className="hover-elevate cursor-pointer"
      onClick={() => handleEdit(issue)}
      data-testid={`issue-card-${issue.id}`}
    >
      <CardContent className="p-3">
        <div className="flex items-start gap-2">
          <div className="flex-shrink-0 mt-0.5">{statusIcon(issue.status)}</div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm truncate">{issue.title}</p>
            {issue.description && (
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                {issue.description}
              </p>
            )}
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              {issue.category && (
                <Badge variant="outline" className="text-xs">
                  {issue.category}
                </Badge>
              )}
              {issue.openedAt && (
                <span className="text-xs text-muted-foreground">
                  Opened {formatDate(issue.openedAt)}
                </span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-semibold">Issues</h1>
            <p className="text-sm text-muted-foreground">Track ongoing matters</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((col) => (
            <div key={col} className="space-y-3">
              <Skeleton className="h-6 w-24" />
              {[1, 2].map((i) => (
                <Card key={i}>
                  <CardContent className="p-3">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-3 w-3/4 mt-2" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-issues-title">Issues</h1>
          <p className="text-sm text-muted-foreground">
            {issues?.length ?? 0} tracked matters
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={handleOpenChange}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-issue">
              <Plus className="h-4 w-4 mr-2" />
              New Issue
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingIssue ? "Edit Issue" : "Create New Issue"}
              </DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title *</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-issue-title" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select..." />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="authorization">Authorization</SelectItem>
                            <SelectItem value="scheduling">Scheduling</SelectItem>
                            <SelectItem value="billing">Billing</SelectItem>
                            <SelectItem value="school">School</SelectItem>
                            <SelectItem value="therapy">Therapy</SelectItem>
                            <SelectItem value="general">General</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="open">Open</SelectItem>
                            <SelectItem value="waiting">Waiting</SelectItem>
                            <SelectItem value="resolved">Resolved</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea rows={3} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="aiNotes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>AI Notes</FormLabel>
                      <FormControl>
                        <Textarea rows={2} placeholder="AI analysis..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleOpenChange(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                    data-testid="button-save-issue"
                  >
                    {createMutation.isPending || updateMutation.isPending
                      ? "Saving..."
                      : editingIssue
                      ? "Update"
                      : "Create Issue"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-destructive" />
            <h2 className="font-semibold text-sm">Open</h2>
            <Badge variant="destructive" className="text-xs">
              {openIssues.length}
            </Badge>
          </div>
          {openIssues.length > 0 ? (
            openIssues.map((issue) => <IssueCard key={issue.id} issue={issue} />)
          ) : (
            <Card className="border-dashed">
              <CardContent className="p-4 text-center text-sm text-muted-foreground">
                No open issues
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Hourglass className="h-4 w-4 text-yellow-500" />
            <h2 className="font-semibold text-sm">Waiting</h2>
            <Badge variant="secondary" className="text-xs">
              {waitingIssues.length}
            </Badge>
          </div>
          {waitingIssues.length > 0 ? (
            waitingIssues.map((issue) => <IssueCard key={issue.id} issue={issue} />)
          ) : (
            <Card className="border-dashed">
              <CardContent className="p-4 text-center text-sm text-muted-foreground">
                No issues waiting
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            <h2 className="font-semibold text-sm">Resolved</h2>
            <Badge variant="outline" className="text-xs">
              {resolvedIssues.length}
            </Badge>
          </div>
          {resolvedIssues.length > 0 ? (
            resolvedIssues.map((issue) => <IssueCard key={issue.id} issue={issue} />)
          ) : (
            <Card className="border-dashed">
              <CardContent className="p-4 text-center text-sm text-muted-foreground">
                No resolved issues
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
