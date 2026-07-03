import { useState } from "react";
import { Layout } from "@/components/layout";
import { useListTasks, useDeleteTask, useUpdateTask, getListTasksQueryKey, TaskStatus } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Trash2, Edit, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TaskForm } from "@/components/task-form";

export default function Tasks() {
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "all">("all");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<number | undefined>();

  const { data: tasks, isLoading } = useListTasks(statusFilter !== "all" ? { status: statusFilter } : undefined);
  const deleteMutation = useDeleteTask();
  const updateMutation = useUpdateTask();
  const queryClient = useQueryClient();

  const handleDelete = (id: number) => {
    deleteMutation.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
      }
    });
  };

  const handleToggleStatus = (id: number, currentStatus: string) => {
    const newStatus = currentStatus === 'done' ? 'todo' : 'done';
    updateMutation.mutate({ id, data: { status: newStatus as any } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
      }
    });
  };

  const handleEdit = (id: number) => {
    setEditingTaskId(id);
    setIsFormOpen(true);
  };

  const handleCreate = () => {
    setEditingTaskId(undefined);
    setIsFormOpen(true);
  };

  const handleFormSuccess = () => {
    setIsFormOpen(false);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-500 hover:bg-red-600';
      case 'high': return 'bg-orange-500 hover:bg-orange-600';
      case 'medium': return 'bg-blue-500 hover:bg-blue-600';
      case 'low': return 'bg-gray-500 hover:bg-gray-600';
      default: return 'bg-gray-500';
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Tasks</h1>
            <p className="text-muted-foreground mt-1">Manage your pending and completed work.</p>
          </div>
          
          <div className="flex items-center gap-3">
            <Select value={statusFilter} onValueChange={(val: any) => setStatusFilter(val)}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tasks</SelectItem>
                <SelectItem value="todo">To Do</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="done">Done</SelectItem>
              </SelectContent>
            </Select>

            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
              <Button onClick={handleCreate} className="gap-2">
                <Plus className="h-4 w-4" />
                New Task
              </Button>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>{editingTaskId ? 'Edit Task' : 'Create Task'}</DialogTitle>
                </DialogHeader>
                <TaskForm taskId={editingTaskId} onSuccess={handleFormSuccess} />
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center p-12"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>
        ) : tasks?.length === 0 ? (
          <div className="text-center p-12 bg-card rounded-lg border border-dashed border-border flex flex-col items-center">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-4">
              <Plus className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-medium">No tasks found</h3>
            <p className="text-muted-foreground mt-1 mb-4">Get started by creating your first task.</p>
            <Button onClick={handleCreate} variant="outline">Create a task</Button>
          </div>
        ) : (
          <div className="space-y-3">
            {tasks?.map(task => (
              <Card key={task.id} className={`transition-all duration-200 ${task.status === 'done' ? 'opacity-60 bg-muted/50' : 'hover:border-primary/50'}`}>
                <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
                  <div className="flex items-start sm:items-center gap-4">
                    <div className="pt-1 sm:pt-0">
                      <input 
                        type="checkbox" 
                        checked={task.status === 'done'}
                        onChange={() => handleToggleStatus(task.id, task.status)}
                        className="h-5 w-5 rounded-md border-primary/30 text-primary focus:ring-primary/20 transition-all"
                      />
                    </div>
                    <div>
                      <h3 className={`font-semibold text-lg ${task.status === 'done' ? 'line-through text-muted-foreground' : ''}`}>
                        {task.title}
                      </h3>
                      {task.description && (
                        <p className={`text-sm mt-1 line-clamp-1 ${task.status === 'done' ? 'text-muted-foreground/70' : 'text-muted-foreground'}`}>
                          {task.description}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2 mt-2 items-center">
                        <Badge className={`${getPriorityColor(task.priority)} text-white border-none shadow-none`}>
                          {task.priority}
                        </Badge>
                        <Badge variant="secondary" className="bg-secondary/50 text-secondary-foreground border-none">
                          {task.category}
                        </Badge>
                        <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-1 rounded-md">
                          {task.estimatedHours}h est.
                        </span>
                        {task.dueDate && (
                          <span className="text-xs text-muted-foreground border border-border px-2 py-1 rounded-md">
                            Due: {task.dueDate}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex sm:flex-col gap-2 justify-end self-end sm:self-auto">
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(task.id)} className="h-8 text-muted-foreground hover:text-foreground">
                      <Edit className="h-4 w-4 mr-1.5" />
                      <span className="sr-only sm:not-sr-only">Edit</span>
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(task.id)} disabled={deleteMutation.isPending} className="h-8 text-destructive hover:bg-destructive/10 hover:text-destructive">
                      <Trash2 className="h-4 w-4 mr-1.5" />
                      <span className="sr-only sm:not-sr-only">Delete</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
