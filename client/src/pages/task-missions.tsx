import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ChevronLeft, Loader2, Pencil, Trash2 } from "lucide-react";
import { useLocation } from "wouter";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import EmptyState from "@/components/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import "./task-missions.css";

interface TaskProgress {
  id: number;
  description: string;
  requiredInvites: number;
  reward: number;
  isCompleted: boolean;
  canClaim: boolean;
  currentInvites: number;
}

interface EditableTask {
  id: number;
  description: string;
  requiredInvites: number;
  reward: number;
}

interface TaskForm {
  description: string;
  requiredInvites: string;
  reward: string;
}

function formatReward(reward: number): string {
  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(reward) || 0);
}

export default function TaskMissionsPage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [managing, setManaging] = useState(false);
  const [pinDialogOpen, setPinDialogOpen] = useState(false);
  const [adminPin, setAdminPin] = useState("");
  const [editingTask, setEditingTask] = useState<EditableTask | null>(null);
  const [taskForm, setTaskForm] = useState<TaskForm>({
    description: "",
    requiredInvites: "",
    reward: "",
  });
  const [deletingTask, setDeletingTask] = useState<EditableTask | null>(null);

  const tasksQuery = useQuery<TaskProgress[]>({
    queryKey: ["/api/tasks"],
  });

  const verifyAdminMutation = useMutation({
    mutationFn: async (pin: string) => {
      const response = await apiRequest("POST", "/api/admin/verify-pin", { pin });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Impossible d’ouvrir la gestion des tâches.");
      }
      return response.json();
    },
    onSuccess: () => {
      setPinDialogOpen(false);
      setAdminPin("");
      setManaging(true);
    },
    onError: (error: Error) => {
      toast({ title: error.message, variant: "destructive" });
    },
  });

  const claimMutation = useMutation({
    mutationFn: async (taskId: number) => {
      const response = await apiRequest("POST", `/api/tasks/${taskId}/claim`);
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Impossible de recevoir la récompense.");
      }
      return response.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      await refreshUser();
      toast({ title: "Récompense reçue", description: "La récompense a été ajoutée à votre solde." });
    },
    onError: (error: Error) => {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ id, values }: { id: number; values: Omit<TaskForm, "requiredInvites" | "reward"> & { requiredInvites: number; reward: number } }) => {
      const response = await apiRequest("PATCH", `/api/admin/tasks/${id}`, values);
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Impossible d’enregistrer la tâche.");
      }
      return response.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      setEditingTask(null);
      toast({ title: "Tâche modifiée" });
    },
    onError: (error: Error) => {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (taskId: number) => {
      const response = await apiRequest("DELETE", `/api/admin/tasks/${taskId}`);
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Impossible de supprimer la tâche.");
      }
      return response.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      setDeletingTask(null);
      toast({ title: "Tâche supprimée", description: "Elle n’apparaît plus dans la liste des utilisateurs." });
    },
    onError: (error: Error) => {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    },
  });

  if (!user) return null;

  const requestTaskManagement = () => {
    if (!user.isAdmin) return;
    if (user.isAdminPasswordRequired === false) {
      verifyAdminMutation.mutate("");
      return;
    }
    setPinDialogOpen(true);
  };

  const startEditing = (task: TaskProgress) => {
    setEditingTask({
      id: task.id,
      description: task.description,
      requiredInvites: task.requiredInvites,
      reward: task.reward,
    });
    setTaskForm({
      description: task.description,
      requiredInvites: String(task.requiredInvites),
      reward: String(task.reward),
    });
  };

  const saveTask = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingTask) return;
    updateTaskMutation.mutate({
      id: editingTask.id,
      values: {
        description: taskForm.description.trim(),
        requiredInvites: Number(taskForm.requiredInvites),
        reward: Number(taskForm.reward),
      },
    });
  };

  return (
    <main className="task-missions-page">
      <header className="task-missions-header">
        <button
          type="button"
          className="task-missions-back"
          onClick={() => navigate("/")}
          aria-label="Retour à l’accueil"
          data-testid="button-back-task-missions"
        >
          <ChevronLeft aria-hidden="true" />
          <span>Retour</span>
        </button>
        <h1>Tâche</h1>
        {user.isAdmin && (
          <button
            type="button"
            className="task-missions-manage"
            onClick={() => managing ? setManaging(false) : requestTaskManagement()}
            disabled={verifyAdminMutation.isPending}
            data-testid="button-manage-tasks"
          >
            {verifyAdminMutation.isPending ? <Loader2 aria-hidden="true" /> : managing ? "Terminer" : "Gérer"}
          </button>
        )}
      </header>

      <section className="task-missions-list" aria-label="Liste des tâches">
        {tasksQuery.isLoading ? (
          <div className="task-missions-state" role="status">
            <Loader2 aria-hidden="true" />
            <span>Chargement des tâches…</span>
          </div>
        ) : tasksQuery.isError ? (
          <div className="task-missions-state task-missions-error" role="alert">
            Impossible de charger les tâches. Réessayez plus tard.
          </div>
        ) : !tasksQuery.data?.length ? (
          <EmptyState className="task-missions-state" fixedPage>
            <span>Aucune tâche disponible pour le moment.</span>
          </EmptyState>
        ) : (
          tasksQuery.data.map((task) => (
            <article className="task-mission-card" key={task.id} data-testid={`task-mission-${task.id}`}>
              <div className="task-mission-main">
                <div className="task-mission-copy">
                  <h2>{task.description}</h2>
                  <p>Récompenses de mission {formatReward(task.reward)}</p>
                </div>
                <div className="task-mission-progress">
                  <span className={`task-mission-status${task.isCompleted ? " is-complete" : task.canClaim ? " is-claimable" : ""}`}>
                    {task.isCompleted ? "Terminée" : task.canClaim ? "À réclamer" : "Non terminée"}
                  </span>
                  <span className="task-mission-count" aria-label={`${task.currentInvites} sur ${task.requiredInvites}`}>
                    {task.currentInvites} / {task.requiredInvites}
                  </span>
                  {task.canClaim && !task.isCompleted && (
                    <button
                      type="button"
                      className="task-mission-claim"
                      onClick={() => claimMutation.mutate(task.id)}
                      disabled={claimMutation.isPending}
                      data-testid={`button-claim-task-${task.id}`}
                    >
                      {claimMutation.isPending ? <Loader2 aria-hidden="true" /> : "Recevoir"}
                    </button>
                  )}
                </div>
              </div>
              {managing && user.isAdmin && (
                <div className="task-mission-admin-actions">
                  <button type="button" onClick={() => startEditing(task)} data-testid={`button-edit-task-${task.id}`}>
                    <Pencil aria-hidden="true" />
                    Modifier
                  </button>
                  <button type="button" onClick={() => setDeletingTask(task)} data-testid={`button-delete-task-${task.id}`}>
                    <Trash2 aria-hidden="true" />
                    Supprimer
                  </button>
                </div>
              )}
            </article>
          ))
        )}
      </section>

      <Dialog open={pinDialogOpen} onOpenChange={(open) => {
        setPinDialogOpen(open);
        if (!open) setAdminPin("");
      }}>
        <DialogContent className="task-missions-dialog">
          <DialogHeader>
            <DialogTitle>Code d’accès administrateur</DialogTitle>
            <DialogDescription>Confirmez votre code PIN pour modifier les tâches.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              verifyAdminMutation.mutate(adminPin);
            }}
          >
            <Label htmlFor="task-admin-pin">Code PIN</Label>
            <Input
              id="task-admin-pin"
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              maxLength={8}
              value={adminPin}
              onChange={(event) => setAdminPin(event.target.value)}
              data-testid="input-task-admin-pin"
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPinDialogOpen(false)}>Annuler</Button>
              <Button type="submit" disabled={verifyAdminMutation.isPending || adminPin.length < 4}>
                {verifyAdminMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Confirmer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editingTask)} onOpenChange={(open) => !open && setEditingTask(null)}>
        <DialogContent className="task-missions-dialog">
          <DialogHeader>
            <DialogTitle>Modifier la tâche</DialogTitle>
            <DialogDescription>Le nouveau seuil et la nouvelle récompense s’appliqueront aux prochaines réclamations.</DialogDescription>
          </DialogHeader>
          <form onSubmit={saveTask}>
            <Label htmlFor="task-description">Description</Label>
            <Input
              id="task-description"
              value={taskForm.description}
              onChange={(event) => setTaskForm((current) => ({ ...current, description: event.target.value }))}
              maxLength={180}
              required
              data-testid="input-task-description"
            />
            <Label htmlFor="task-required-invites">Nombre d’invitations valides</Label>
            <Input
              id="task-required-invites"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={taskForm.requiredInvites}
              onChange={(event) => setTaskForm((current) => ({ ...current, requiredInvites: event.target.value }))}
              required
              data-testid="input-task-required-invites"
            />
            <Label htmlFor="task-reward">Récompense (FCFA)</Label>
            <Input
              id="task-reward"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              value={taskForm.reward}
              onChange={(event) => setTaskForm((current) => ({ ...current, reward: event.target.value }))}
              required
              data-testid="input-task-reward"
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingTask(null)}>Annuler</Button>
              <Button
                type="submit"
                disabled={updateTaskMutation.isPending || !taskForm.description.trim()}
                data-testid="button-save-task"
              >
                {updateTaskMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Enregistrer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deletingTask)} onOpenChange={(open) => !open && setDeletingTask(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cette tâche ?</AlertDialogTitle>
            <AlertDialogDescription>
              Elle sera retirée de la liste active. Les récompenses déjà reçues et leur historique seront conservés.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteTaskMutation.isPending}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                if (deletingTask) deleteTaskMutation.mutate(deletingTask.id);
              }}
              disabled={deleteTaskMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete-task"
            >
              {deleteTaskMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
