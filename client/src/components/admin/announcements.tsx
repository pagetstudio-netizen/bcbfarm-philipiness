import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ImagePlus, Loader2, Pencil, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import EmptyState from "@/components/empty-state";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  MAX_ANNOUNCEMENT_BODY_LENGTH,
  MAX_ANNOUNCEMENT_IMAGE_LENGTH,
  MAX_ANNOUNCEMENT_TITLE_LENGTH,
  type AnnouncementDraft,
  type AnnouncementPost,
} from "@shared/announcements";

const emptyDraft: AnnouncementDraft = { title: "", body: "", image: "" };
const MAX_IMAGE_FILE_SIZE = 1_900_000;

async function readImageFile(file: File): Promise<string> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Choisissez une image PNG, JPEG ou WebP.");
  }
  if (file.size > MAX_IMAGE_FILE_SIZE) {
    throw new Error("L’image ne peut pas dépasser 1,9 Mo.");
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string" || reader.result.length > MAX_ANNOUNCEMENT_IMAGE_LENGTH) {
        reject(new Error("L’image est trop volumineuse."));
        return;
      }
      resolve(reader.result);
    };
    reader.onerror = () => reject(new Error("Impossible de lire cette image."));
    reader.readAsDataURL(file);
  });
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminAnnouncements() {
  const { toast } = useToast();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<AnnouncementDraft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isReadingImage, setIsReadingImage] = useState(false);
  const {
    data: announcements = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<AnnouncementPost[]>({
    queryKey: ["/api/admin/announcements"],
  });

  const saveMutation = useMutation({
    mutationFn: async (input: { id: string | null; draft: AnnouncementDraft }) => {
      const response = input.id
        ? await apiRequest("PUT", `/api/admin/announcements/${input.id}`, input.draft)
        : await apiRequest("POST", "/api/admin/announcements", input.draft);
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Impossible d’enregistrer l’annonce.");
      }
      return response.json() as Promise<AnnouncementPost>;
    },
    onSuccess: (_announcement, input) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/announcements"] });
      queryClient.invalidateQueries({ queryKey: ["/api/announcements"] });
      setDraft(emptyDraft);
      setEditingId(null);
      if (imageInputRef.current) imageInputRef.current.value = "";
      toast({
        title: input.id ? "Annonce modifiée" : "Annonce publiée",
        description: "Elle est maintenant visible dans l’onglet Annonce.",
      });
    },
    onError: (error: Error) => toast({ title: "Erreur", description: error.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/admin/announcements/${id}`);
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Impossible de supprimer cette annonce.");
      }
      return response.json();
    },
    onSuccess: (_result, deletedId) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/announcements"] });
      queryClient.invalidateQueries({ queryKey: ["/api/announcements"] });
      if (editingId === deletedId) {
        setDraft(emptyDraft);
        setEditingId(null);
      }
      toast({ title: "Annonce supprimée" });
    },
    onError: (error: Error) => toast({ title: "Erreur", description: error.message, variant: "destructive" }),
  });

  const handleImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setIsReadingImage(true);
    try {
      const image = await readImageFile(file);
      setDraft((current) => ({ ...current, image }));
    } catch (error) {
      input.value = "";
      toast({
        title: "Image non ajoutée",
        description: error instanceof Error ? error.message : "Impossible de lire cette image.",
        variant: "destructive",
      });
    } finally {
      setIsReadingImage(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    saveMutation.mutate({ id: editingId, draft });
  };

  const startEditing = (announcement: AnnouncementPost) => {
    setEditingId(announcement.id);
    setDraft({
      title: announcement.title,
      body: announcement.body,
      image: announcement.image,
    });
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const resetEditor = () => {
    setEditingId(null);
    setDraft(emptyDraft);
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  return (
    <div className="space-y-4" data-testid="admin-announcements">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle>{editingId ? "Modifier l’annonce" : "Publier une annonce"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="announcement-title">Titre</Label>
              <Input
                id="announcement-title"
                value={draft.title}
                maxLength={MAX_ANNOUNCEMENT_TITLE_LENGTH}
                onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
                placeholder="Ex. Informations importantes"
                required
                data-testid="input-announcement-title"
              />
              <p className="text-right text-xs text-muted-foreground">
                {draft.title.length}/{MAX_ANNOUNCEMENT_TITLE_LENGTH}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="announcement-body">Texte de l’annonce</Label>
              <Textarea
                id="announcement-body"
                value={draft.body}
                maxLength={MAX_ANNOUNCEMENT_BODY_LENGTH}
                onChange={(event) => setDraft((current) => ({ ...current, body: event.target.value }))}
                placeholder={"Rédigez votre annonce.\n\nSéparez les paragraphes par une ligne vide."}
                className="min-h-36 resize-y"
                required
                data-testid="input-announcement-body"
              />
              <p className="text-right text-xs text-muted-foreground">
                {draft.body.length}/{MAX_ANNOUNCEMENT_BODY_LENGTH}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="announcement-image">Image (facultative)</Label>
              <input
                ref={imageInputRef}
                id="announcement-image"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(event) => void handleImageChange(event)}
                data-testid="input-announcement-image"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={isReadingImage}
                  data-testid="button-select-announcement-image"
                >
                  {isReadingImage ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ImagePlus className="mr-2 h-4 w-4" />}
                  Choisir une image
                </Button>
                {draft.image && (
                  <Button type="button" variant="ghost" onClick={() => {
                    setDraft((current) => ({ ...current, image: "" }));
                    if (imageInputRef.current) imageInputRef.current.value = "";
                  }}>
                    <X className="mr-2 h-4 w-4" />
                    Retirer l’image
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground">PNG, JPEG ou WebP, jusqu’à 1,9 Mo.</p>
              {draft.image && (
                <img
                  src={draft.image}
                  alt="Aperçu de l’annonce"
                  className="mt-2 max-h-56 w-full rounded-lg border object-contain"
                  data-testid="image-announcement-preview"
                />
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={saveMutation.isPending || isReadingImage} data-testid="button-save-announcement">
                {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingId ? "Enregistrer les modifications" : "Publier l’annonce"}
              </Button>
              {editingId && (
                <Button type="button" variant="outline" onClick={resetEditor} disabled={saveMutation.isPending}>
                  Annuler
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <section className="space-y-3" aria-labelledby="admin-announcements-list-title">
        <div className="flex items-center justify-between gap-3">
          <h2 id="admin-announcements-list-title" className="text-lg font-semibold">
            Annonces publiées
          </h2>
          <span className="text-sm text-muted-foreground">{announcements.length}</span>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-10" aria-label="Chargement des annonces">
            <Loader2 className="h-7 w-7 animate-spin text-primary" />
          </div>
        ) : isError ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-8 text-center text-sm text-muted-foreground">
              <p>Impossible de charger les annonces.</p>
              <Button variant="outline" onClick={() => void refetch()}>Réessayer</Button>
            </CardContent>
          </Card>
        ) : announcements.length === 0 ? (
          <Card data-testid="admin-announcements-empty">
            <CardContent className="py-8 text-muted-foreground">
              <EmptyState size="compact">
                <p>Aucune annonce publiée.</p>
              </EmptyState>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {announcements.map((announcement) => (
              <Card key={announcement.id} data-testid={`admin-announcement-${announcement.id}`}>
                {announcement.image && (
                  <img src={announcement.image} alt="" className="max-h-64 w-full rounded-t-lg object-cover" />
                )}
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <CardTitle className="break-words text-base">{announcement.title}</CardTitle>
                      <p className="mt-1 text-xs text-muted-foreground">{formatDate(announcement.updatedAt)}</p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Modifier ${announcement.title}`}
                        onClick={() => startEditing(announcement)}
                        data-testid={`button-edit-announcement-${announcement.id}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="text-red-600"
                        aria-label={`Supprimer ${announcement.title}`}
                        onClick={() => {
                          if (window.confirm(`Supprimer l’annonce « ${announcement.title} » ?`)) {
                            deleteMutation.mutate(announcement.id);
                          }
                        }}
                        disabled={deleteMutation.isPending}
                        data-testid={`button-delete-announcement-${announcement.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
                  {announcement.body}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
