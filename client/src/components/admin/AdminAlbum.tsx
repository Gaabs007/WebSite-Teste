import { FileUploadField } from "@/components/admin/FileUploadField";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import type { UploadedFileRef } from "@/lib/uploadFile";
import { trpc } from "@/lib/trpc";
import { Edit2, Image as ImageIcon, Loader2, Plus, Trash2 } from "lucide-react";

type AlbumForm = {
  title: string;
  description: string;
  images: UploadedFileRef[];
};

const emptyForm: AlbumForm = {
  title: "",
  description: "",
  images: [],
};

export default function AdminAlbum() {
  const { data: posts = [], isLoading, refetch } = trpc.albumPosts.list.useQuery();
  const createMutation = trpc.albumPosts.create.useMutation();
  const updateMutation = trpc.albumPosts.update.useMutation();
  const deleteMutation = trpc.albumPosts.delete.useMutation();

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
  } = useAdminCrud<(typeof posts)[number], AlbumForm, any, any>({
    emptyForm,
    createMutation,
    updateMutation,
    deleteMutation,
    refetch,
    toCreatePayload: (form) => {
      if (form.images.length === 0) return null;
      return {
        title: form.title,
        description: form.description,
        imageFileIds: form.images.map((file) => file.id),
      };
    },
    toUpdatePayload: (id, form) => {
      if (form.images.length === 0) return null;
      return {
        id,
        title: form.title,
        description: form.description,
        imageFileIds: form.images.map((file) => file.id),
      };
    },
    toEditForm: (post) => ({
      title: post.title,
      description: post.description || "",
      images: (post.imageFiles ?? []).map((file) => ({
        id: file.id,
        url: file.url,
        originalName: file.originalName,
      })),
    }),
    labels: {
      createSuccess: "Postagem criada com sucesso!",
      updateSuccess: "Postagem atualizada com sucesso!",
      deleteSuccess: "Postagem deletada com sucesso!",
      saveError: "Erro ao salvar postagem",
      deleteError: "Erro ao deletar postagem",
      validationError: "Envie pelo menos uma imagem",
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Gerenciar Álbum</h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4 mr-2" />
              Nova Postagem
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto overflow-x-hidden">
            <DialogHeader>
              <DialogTitle>
                {editingId ? "Editar Postagem" : "Criar Nova Postagem"}
              </DialogTitle>
              <DialogDescription>
                Preencha os dados da postagem abaixo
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
                  placeholder="Título da postagem"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Descrição</label>
                <Textarea
                  className="break-all whitespace-pre-wrap"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Descrição da postagem"
                  rows={3}
                />
              </div>
              <FileUploadField
                label="Imagens"
                required
                multiple
                folder="album"
                accept="image/*"
                value={formData.images}
                onChange={(images) => setFormData({ ...formData, images })}
                hint="Você pode selecionar várias imagens de uma vez"
              />
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving || formData.images.length === 0}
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
      ) : posts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <ImageIcon className="w-12 h-12 text-foreground/30 mb-4" />
            <p className="text-foreground/60">Nenhuma postagem criada ainda</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => {
            const images = post.imageUrls ?? [];
            return (
              <Card key={post.id} className="overflow-hidden">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <CardTitle>{post.title}</CardTitle>
                      <CardDescription className="mt-1">
                        {images.length} imagem{images.length !== 1 ? "s" : ""}
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => openEdit(post)}>
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() =>
                          handleDelete(
                            post.id,
                            "Tem certeza que deseja deletar esta postagem?"
                          )
                        }
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-foreground/80 line-clamp-2 mb-3 break-words whitespace-normal">
                    {post.description || "Sem descrição"}
                  </p>
                  <div className="flex gap-2 flex-wrap">
                    {images.slice(0, 3).map((url: string, idx: number) => (
                      <div
                        key={idx}
                        className="w-16 h-16 rounded overflow-hidden bg-foreground/10"
                      >
                        <img
                          src={url}
                          alt={`Preview ${idx}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                    {images.length > 3 && (
                      <div className="w-16 h-16 rounded bg-foreground/10 flex items-center justify-center text-sm font-medium">
                        +{images.length - 3}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
