import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createBook, updateReadingState, deleteUserBook, logProgress } from "@/app/actions";

export function useCreateBook() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: async (formData: FormData) => {
      return createBook(formData);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["library"] });
      if (res?.userBookId) {
        router.push(`/library/${res.userBookId}`);
      }
    },
  });
}

export function useUpdateReadingState() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userBookId, formData }: { userBookId: string; formData: FormData }) => {
      return updateReadingState(userBookId, formData);
    },
    onSuccess: (_, { userBookId }) => {
      queryClient.invalidateQueries({ queryKey: ["library"] });
      queryClient.invalidateQueries({ queryKey: ["book", userBookId] });
    },
  });
}

export function useDeleteUserBook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userBookId: string) => {
      return deleteUserBook(userBookId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["library"] });
    },
  });
}

export function useLogProgress() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userBookId, formData }: { userBookId: string; formData: FormData }) => {
      return logProgress(userBookId, formData);
    },
    onSuccess: (_, { userBookId }) => {
      queryClient.invalidateQueries({ queryKey: ["library"] });
      queryClient.invalidateQueries({ queryKey: ["book", userBookId] });
    },
  });
}
