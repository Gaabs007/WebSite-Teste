import { useState, type FormEvent } from "react";
import { toast } from "sonner";

type MutationLike<TInput> = {
  mutateAsync: (input: TInput) => Promise<unknown>;
  isPending: boolean;
};

type UseAdminCrudOptions<TItem, TForm, TCreate, TUpdate> = {
  emptyForm: TForm;
  createMutation: MutationLike<TCreate>;
  updateMutation: MutationLike<TUpdate>;
  deleteMutation: MutationLike<number>;
  refetch: () => unknown;
  toCreatePayload: (form: TForm) => TCreate | null;
  toUpdatePayload: (id: number, form: TForm) => TUpdate | null;
  toEditForm: (item: TItem) => TForm;
  labels: {
    createSuccess: string;
    updateSuccess: string;
    deleteSuccess: string;
    saveError: string;
    deleteError: string;
    validationError?: string;
  };
};

/**
 * Shared create/edit/delete dialog state for admin resource tabs.
 * Pass the list item type as the first generic: `useAdminCrud<PodcastView, Form, ...>(...)`.
 */
export function useAdminCrud<
  TItem extends { id: number },
  TForm,
  TCreate,
  TUpdate,
>(options: UseAdminCrudOptions<TItem, TForm, TCreate, TUpdate>) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState(options.emptyForm);

  const reset = () => {
    setFormData(options.emptyForm);
    setEditingId(null);
  };

  const openCreate = () => {
    reset();
    setOpen(true);
  };

  const openEdit = (item: TItem) => {
    setFormData(options.toEditForm(item));
    setEditingId(item.id);
    setOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    try {
      if (editingId) {
        const payload = options.toUpdatePayload(editingId, formData);
        if (!payload) {
          toast.error(options.labels.validationError ?? "Dados inválidos");
          return;
        }
        await options.updateMutation.mutateAsync(payload);
        toast.success(options.labels.updateSuccess);
      } else {
        const payload = options.toCreatePayload(formData);
        if (!payload) {
          toast.error(options.labels.validationError ?? "Dados inválidos");
          return;
        }
        await options.createMutation.mutateAsync(payload);
        toast.success(options.labels.createSuccess);
      }
      setOpen(false);
      reset();
      options.refetch();
    } catch {
      toast.error(options.labels.saveError);
    }
  };

  const handleDelete = async (id: number, confirmMessage: string) => {
    if (!confirm(confirmMessage)) return;
    try {
      await options.deleteMutation.mutateAsync(id);
      toast.success(options.labels.deleteSuccess);
      options.refetch();
    } catch {
      toast.error(options.labels.deleteError);
    }
  };

  return {
    open,
    setOpen,
    editingId,
    formData,
    setFormData,
    openCreate,
    openEdit,
    handleSubmit,
    handleDelete,
    isSaving:
      options.createMutation.isPending || options.updateMutation.isPending,
  };
}
