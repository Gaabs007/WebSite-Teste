import { FileUploadField } from "@/components/admin/FileUploadField";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAdminCrud } from "@/hooks/useAdminCrud";
import type { UploadedFileRef } from "@/lib/uploadFile";
import { trpc } from "@/lib/trpc";
import { Edit2, ExternalLink, FileText, Loader2, Plus, Trash2 } from "lucide-react";

type DocumentForm = {
  title: string;
  description: string;
  files: UploadedFileRef[];
};

const emptyForm: DocumentForm = {
  title: "",
  description: "",
  files: [],
};

export default function AdminDocuments() {
  const {
    data: documents = [],
    isLoading,
    refetch,
  } = trpc.documents.list.useQuery();

  const createMutation = trpc.documents.create.useMutation();
  const updateMutation = trpc.documents.update.useMutation();
  const deleteMutation = trpc.documents.delete.useMutation();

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
  } = useAdminCrud<(typeof documents)[number], DocumentForm, any, any>({
    emptyForm,
    createMutation,
    updateMutation,
    deleteMutation,
    refetch,
    toCreatePayload: (form) => {
      if (!form.files[0]) return null;
      return {
        title: form.title,
        description: form.description,
        fileId: form.files[0].id,
      };
    },
    toUpdatePayload: (id, form) => {
      if (!form.files[0]) return null;
      return {
        id,
        title: form.title,
        description: form.description,
        fileId: form.files[0].id,
      };
    },
    toEditForm: (document) => ({
      title: document.title,
      description: document.description || "",
      files: [
        {
          id: document.fileId,
          url: document.documentUrl,
          originalName: document.file.originalName,
        },
      ],
    }),
    labels: {
      createSuccess: "Documento criado com sucesso!",
      updateSuccess: "Documento atualizado com sucesso!",
      deleteSuccess: "Documento deletado com sucesso!",
      saveError: "Erro ao salvar documento",
      deleteError: "Erro ao deletar documento",
      validationError: "Envie o arquivo do documento",
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Gerenciar Documentos</h2>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4 mr-2" />
              Novo Documento
            </Button>
          </DialogTrigger>

          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingId ? "Editar Documento" : "Criar Novo Documento"}
              </DialogTitle>
              <DialogDescription>
                Preencha os dados do documento abaixo
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Título</label>
                <Input
                  required
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      title: e.target.value,
                    })
                  }
                  placeholder="Título do documento"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Descrição
                </label>
                <Textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      description: e.target.value,
                    })
                  }
                  placeholder="Descrição do documento"
                  rows={3}
                />
              </div>

              <FileUploadField
                label="Arquivo do documento"
                required
                folder="documents"
                accept=".pdf,application/pdf"
                value={formData.files}
                onChange={(files) => setFormData({ ...formData, files })}
                hint="Preferencialmente PDF"
              />

              <div className="flex gap-2 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                >
                  Cancelar
                </Button>

                <Button
                  type="submit"
                  disabled={isSaving || formData.files.length === 0}
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : null}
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
      ) : documents.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="w-12 h-12 text-foreground/30 mb-4" />
            <p className="text-foreground/60">
              Nenhum documento cadastrado ainda
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {documents.map((document) => (
            <Card key={document.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle>{document.title}</CardTitle>
                    <CardDescription className="mt-1">
                      Documento PDF
                    </CardDescription>
                  </div>

                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" asChild>
                      <a
                        href={document.documentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEdit(document)}
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>

                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() =>
                        handleDelete(
                          document.id,
                          "Tem certeza que deseja deletar este documento?"
                        )
                      }
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent>
                <p className="text-sm text-foreground/80 mb-4">
                  {document.description || "Sem descrição"}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
