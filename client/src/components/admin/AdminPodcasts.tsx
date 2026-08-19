import { ExternalMediaField } from "@/components/admin/ExternalMediaField";
import { FileUploadField } from "@/components/admin/FileUploadField";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import type { UploadedFileRef } from "@/lib/uploadFile";
import { trpc } from "@/lib/trpc";
import { Edit2, Loader2, Music, Plus, Trash2 } from "lucide-react";

type PodcastForm = {
  title: string;
  description: string;
  mediaType: "audio" | "video";
  mediaFiles: UploadedFileRef[];
  thumbnailFiles: UploadedFileRef[];
};

const emptyForm: PodcastForm = {
  title: "",
  description: "",
  mediaType: "audio",
  mediaFiles: [],
  thumbnailFiles: [],
};

export default function AdminPodcasts() {
  const { data: podcasts = [], isLoading, refetch } = trpc.podcasts.list.useQuery();
  const createMutation = trpc.podcasts.create.useMutation();
  const updateMutation = trpc.podcasts.update.useMutation();
  const deleteMutation = trpc.podcasts.delete.useMutation();

  const {
    open,
    setOpen,
    editingId,
    formData,
    setFormData,
    openCreate,
    openEdit,
    handleSubmit,
    handleDelete,
    isSaving,
  } = useAdminCrud<(typeof podcasts)[number], PodcastForm, any, any>({
    emptyForm,
    createMutation,
    updateMutation,
    deleteMutation,
    refetch,
    toCreatePayload: (form) => {
      if (!form.mediaFiles[0]) return null;
      return {
        title: form.title,
        description: form.description,
        mediaType: form.mediaType,
        mediaFileId: form.mediaFiles[0].id,
        thumbnailFileId: form.thumbnailFiles[0]?.id,
      };
    },
    toUpdatePayload: (id, form) => {
      if (!form.mediaFiles[0]) return null;
      return {
        id,
        title: form.title,
        description: form.description,
        mediaType: form.mediaType,
        mediaFileId: form.mediaFiles[0].id,
        thumbnailFileId: form.thumbnailFiles[0]?.id ?? null,
      };
    },
    toEditForm: (podcast) => ({
      title: podcast.title,
      description: podcast.description || "",
      mediaType: podcast.mediaType,
      mediaFiles: [
        {
          id: podcast.mediaFileId,
          url: podcast.mediaUrl,
          originalName: podcast.mediaFile.originalName,
        },
      ],
      thumbnailFiles:
        podcast.thumbnailFileId && podcast.thumbnailUrl
          ? [
              {
                id: podcast.thumbnailFileId,
                url: podcast.thumbnailUrl,
                originalName: podcast.thumbnailFile?.originalName,
              },
            ]
          : [],
    }),
    labels: {
      createSuccess: "Podcast criado com sucesso!",
      updateSuccess: "Podcast atualizado com sucesso!",
      deleteSuccess: "Podcast deletado com sucesso!",
      saveError: "Erro ao salvar podcast",
      deleteError: "Erro ao deletar podcast",
      validationError:
        "Selecione o arquivo de áudio ou vincule a URL do YouTube",
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Gerenciar Podcasts</h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4 mr-2" />
              Novo Podcast
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingId ? "Editar Podcast" : "Criar Novo Podcast"}
              </DialogTitle>
              <DialogDescription>
                Preencha os dados do podcast abaixo
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Título</label>
                <Input
                  required
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder="Título do podcast"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Descrição</label>
                <Textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Descrição do podcast"
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Tipo de Mídia</label>
                <Select
                  value={formData.mediaType}
                  onValueChange={(value) =>
                    setFormData({
                      ...formData,
                      mediaType: value as "audio" | "video",
                      mediaFiles: [],
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="audio">Áudio</SelectItem>
                    <SelectItem value="video">Vídeo (YouTube)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formData.mediaType === "video" ? (
                <ExternalMediaField
                  label="Vídeo no YouTube"
                  required
                  providerHint="youtube"
                  value={formData.mediaFiles}
                  onChange={(mediaFiles) =>
                    setFormData({ ...formData, mediaFiles })
                  }
                />
              ) : (
                <FileUploadField
                  label="Arquivo de áudio"
                  required
                  folder="podcasts/media"
                  accept="audio/*"
                  value={formData.mediaFiles}
                  onChange={(mediaFiles) =>
                    setFormData({ ...formData, mediaFiles })
                  }
                  hint="Arraste o arquivo de áudio ou clique para selecionar"
                />
              )}

              <FileUploadField
                label="Thumbnail (opcional)"
                folder="podcasts/thumbnails"
                accept="image/*"
                value={formData.thumbnailFiles}
                onChange={(thumbnailFiles) =>
                  setFormData({ ...formData, thumbnailFiles })
                }
              />
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving || formData.mediaFiles.length === 0}
                >
                  {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  {editingId ? "Atualizar" : "Criar"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : podcasts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Music className="w-12 h-12 text-foreground/30 mb-4" />
            <p className="text-foreground/60">Nenhum podcast criado ainda</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {podcasts.map((podcast) => (
            <Card key={podcast.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle>{podcast.title}</CardTitle>
                    <CardDescription className="mt-1">
                      {podcast.mediaType === "audio" ? "🎙️ Áudio" : "🎬 Vídeo"}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEdit(podcast)}>
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() =>
                        handleDelete(
                          podcast.id,
                          "Tem certeza que deseja deletar este podcast?"
                        )
                      }
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-foreground/80 line-clamp-2">
                  {podcast.description || "Sem descrição"}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
