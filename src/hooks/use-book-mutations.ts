import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createBook, updateReadingState } from "@/app/actions";

export function useCreateBook() {
  const router = useRouter();

  return useMutation({
    mutationFn: async (formData: FormData) => {
      return createBook(formData);
    },
    onSuccess: (res) => {
      if (res?.userBookId) {
        router.push(`/library/${res.userBookId}`);
      }
    },
  });
}

export function useUpdateReadingState() {
  return useMutation({
    mutationFn: async ({ userBookId, formData }: { userBookId: string; formData: FormData }) => {
      return updateReadingState(userBookId, formData);
    },
  });
}
