import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "~/lib/api-client";
import type { AntennaPattern, DiagramType, RadiationDataPoint } from "./types";

const ANTENNA_PATTERNS_KEY = ["antenna-patterns"] as const;

export function useAntennaPatterns() {
  return useQuery({
    queryKey: ANTENNA_PATTERNS_KEY,
    queryFn: async (): Promise<AntennaPattern[]> => {
      const res = await apiClient["antenna-patterns"].$get();
      const data = await res.json();
      return data.patterns.map(
        // eslint-disable-next-line @typescript-eslint/no-unused-vars -- createdAt is a DB audit field not used on the frontend
        ({ createdAt, diagramType, ...rest }): AntennaPattern => ({
          ...rest,
          creationDate: rest.creationDate,
          diagramType: diagramType as DiagramType,
          horizontalPattern:
            (rest.horizontalPattern as RadiationDataPoint[] | null) ??
            undefined,
          verticalPattern:
            (rest.verticalPattern as RadiationDataPoint[] | null) ?? undefined,
        }),
      );
    },
  });
}

export function useCreateAntennaPatterns() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (patterns: AntennaPattern[]) => {
      const res = await apiClient["antenna-patterns"].$post({
        json: patterns,
      });
      return res.json();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ANTENNA_PATTERNS_KEY,
      });
    },
  });
}
