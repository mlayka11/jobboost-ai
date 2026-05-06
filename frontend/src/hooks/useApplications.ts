import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { applicationsApi } from "../api/applications";
import type { Application, ApplicationStatus } from "../types";

export function useApplicationsList() {
  return useQuery({
    queryKey: ["applications"],
    queryFn: applicationsApi.list,
  });
}

export function useDeleteApplication() {
  const qc = useQueryClient();
  const { t } = useTranslation();
  return useMutation({
    mutationFn: (id: string) => applicationsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["applications"] });
      toast.success(t("applications.removed"));
    },
    onError: () => toast.error(t("applications.deleteFailed")),
  });
}

export function useMoveApplication() {
  const qc = useQueryClient();
  const { t } = useTranslation();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ApplicationStatus }) =>
      applicationsApi.update(id, { status }),
    onMutate: async ({ id, status }) => {
      await qc.cancelQueries({ queryKey: ["applications"] });
      const prev = qc.getQueryData<Application[]>(["applications"]);
      qc.setQueryData<Application[]>(["applications"], (old = []) =>
        old.map((a) => (a.id === id ? { ...a, status } : a)),
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(["applications"], ctx.prev);
      toast.error(t("applications.moveCardFailed"));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["applications"] }),
  });
}
