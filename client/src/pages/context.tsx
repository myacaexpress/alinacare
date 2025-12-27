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
  FileText,
  Plus,
  Heart,
  DollarSign,
  Calendar,
  GraduationCap,
  Stethoscope,
  Briefcase,
  Info,
  Trash2,
} from "lucide-react";
import type { Context } from "@shared/schema";

const contextFormSchema = z.object({
  category: z.string().min(1, "Category is required"),
  fact: z.string().min(1, "Fact is required"),
  source: z.string().optional(),
});

type ContextFormValues = z.infer<typeof contextFormSchema>;

const categoryConfig: Record<string, { icon: typeof Heart; label: string }> = {
  family: { icon: Heart, label: "Family" },
  budget: { icon: DollarSign, label: "Budget" },
  care_plan: { icon: Calendar, label: "Care Plan" },
  school: { icon: GraduationCap, label: "School" },
  medical: { icon: Stethoscope, label: "Medical" },
  services: { icon: Briefcase, label: "Services" },
  workflow: { icon: Briefcase, label: "Workflow" },
  general: { icon: Info, label: "General" },
};

export default function ContextPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filter, setFilter] = useState<string>("all");
  const { toast } = useToast();

  const { data: contextItems, isLoading } = useQuery<Context[]>({
    queryKey: ["/api/context"],
  });

  const form = useForm<ContextFormValues>({
    resolver: zodResolver(contextFormSchema),
    defaultValues: {
      category: "general",
      fact: "",
      source: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: ContextFormValues) => {
      return apiRequest("POST", "/api/context", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/context"] });
      setDialogOpen(false);
      form.reset();
      toast({ title: "Fact added successfully" });
    },
    onError: () => {
      toast({ title: "Failed to add fact", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/context/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/context"] });
      toast({ title: "Fact removed" });
    },
    onError: () => {
      toast({ title: "Failed to remove fact", variant: "destructive" });
    },
  });

  const handleSubmit = (data: ContextFormValues) => {
    createMutation.mutate(data);
  };

  const handleDelete = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    deleteMutation.mutate(id);
  };

  const categories = Array.from(
    new Set(contextItems?.map((c) => c.category).filter(Boolean))
  );

  const filteredItems =
    filter === "all"
      ? contextItems
      : contextItems?.filter((c) => c.category === filter);

  const groupedItems = filteredItems?.reduce((acc, item) => {
    const cat = item.category || "general";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {} as Record<string, Context[]>);

  const getCategoryIcon = (category: string) => {
    const config = categoryConfig[category] || categoryConfig.general;
    const Icon = config.icon;
    return <Icon className="h-4 w-4" />;
  };

  const getCategoryLabel = (category: string) => {
    return categoryConfig[category]?.label || category;
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-semibold">Context</h1>
            <p className="text-sm text-muted-foreground">Care facts & knowledge</p>
          </div>
        </div>
        <div className="space-y-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="h-5 w-24" />
              {[1, 2].map((j) => (
                <Card key={j}>
                  <CardContent className="p-4">
                    <Skeleton className="h-4 w-full" />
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
          <h1 className="text-2xl font-semibold" data-testid="text-context-title">Context</h1>
          <p className="text-sm text-muted-foreground">
            {contextItems?.length ?? 0} facts about Alina's care
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-context">
              <Plus className="h-4 w-4 mr-2" />
              Add Fact
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Fact</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-context-category">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="family">Family</SelectItem>
                          <SelectItem value="care_plan">Care Plan</SelectItem>
                          <SelectItem value="budget">Budget</SelectItem>
                          <SelectItem value="services">Services</SelectItem>
                          <SelectItem value="school">School</SelectItem>
                          <SelectItem value="medical">Medical</SelectItem>
                          <SelectItem value="workflow">Workflow</SelectItem>
                          <SelectItem value="general">General</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="fact"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fact *</FormLabel>
                      <FormControl>
                        <Textarea
                          rows={3}
                          placeholder="Enter a fact about Alina's care..."
                          {...field}
                          data-testid="input-context-fact"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="source"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Source</FormLabel>
                      <FormControl>
                        <Input placeholder="Where this info came from" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createMutation.isPending}
                    data-testid="button-save-context"
                  >
                    {createMutation.isPending ? "Saving..." : "Add Fact"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <Button
          variant={filter === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("all")}
          data-testid="button-filter-all"
        >
          All
        </Button>
        {categories.map((cat) => (
          <Button
            key={cat}
            variant={filter === cat ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(cat!)}
            className="gap-1"
          >
            {getCategoryIcon(cat!)}
            {getCategoryLabel(cat!)}
          </Button>
        ))}
      </div>

      {groupedItems && Object.keys(groupedItems).length > 0 ? (
        <div className="space-y-6">
          {Object.entries(groupedItems).map(([category, items]) => (
            <div key={category} className="space-y-3">
              <div className="flex items-center gap-2">
                {getCategoryIcon(category)}
                <h2 className="font-semibold text-sm">{getCategoryLabel(category)}</h2>
                <Badge variant="secondary" className="text-xs">
                  {items.length}
                </Badge>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {items.map((item) => (
                  <Card
                    key={item.id}
                    className="group"
                    data-testid={`context-item-${item.id}`}
                  >
                    <CardContent className="p-4 flex items-start gap-3">
                      <div className="flex-1">
                        <p className="text-sm">{item.fact}</p>
                        {item.source && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Source: {item.source}
                          </p>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                        onClick={(e) => handleDelete(e, item.id)}
                        data-testid={`button-delete-context-${item.id}`}
                      >
                        <Trash2 className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-lg font-medium">No context facts</p>
            <p className="text-sm text-muted-foreground mt-1">
              Add facts about Alina's care situation
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
