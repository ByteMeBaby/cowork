import { useCallback, useEffect, useMemo, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import type { ColumnFiltersState } from "@tanstack/react-table";
import {
  Radio,
  EyeOff,
  Calendar,
  BarChart3,
  Cpu,
  Signal,
  Gauge,
  UserPen,
  FileText,
  Waypoints,
  GitBranch,
  MessageSquareText,
} from "lucide-react";
import {
  useAntennaPatterns,
  useCreateAntennaPatterns,
} from "~/features/antenna-patterns/api";
import { AntennaPatternTable } from "~/features/antenna-patterns/components/antenna-pattern-table";
import type { DataTableFilterHandle } from "~/features/antenna-patterns/components/data-table";
import type { FilterType } from "~/features/antenna-patterns/columns";
import { MsiUploadButton } from "~/features/antenna-patterns/components/msi-upload-button";
import { useChatPanel } from "~/features/chat/chat-panel-context";
import { useChatFieldTypes } from "~/features/chat/hooks/use-chat-field-types";
import { apiClient } from "~/lib/api-client";
import type { AntennaPattern } from "~/features/antenna-patterns/types";
import type { SelectOption, TokenFieldType, TokenFilter } from "~/features/chat/types";

export const Route = createFileRoute("/antenna-patterns/")({
  component: AntennaPatternPage,
});

const COLUMN_FILTER_TYPES: Record<string, FilterType> = {
  hidden: "radio",
  creationDate: "date-range",
  patternName: "multi-select",
  diagramType: "select",
  antennaModel: "multi-select",
  bandMHz: "multi-select",
  frequencyMHz: "multi-select",
  gainDbi: "number-range",
  patternCreator: "multi-select",
  originalFileName: "multi-select",
  channelType: "multi-select",
  version: "multi-select",
  comments: "multi-select",
};

function AntennaPatternPage() {
  const { data: patterns = [], isLoading, error } = useAntennaPatterns();
  const createPatterns = useCreateAntennaPatterns();

  const searchColumn = useCallback(
    (key: keyof AntennaPattern) =>
      async (query: string): Promise<SelectOption[]> => {
        const res = await apiClient["antenna-patterns"].$get();
        const data = await res.json();
        const values = [
          ...new Set(
            data.patterns
              .map((p) => {
                const val = p[key];
                return typeof val === "string" || typeof val === "number"
                  ? String(val)
                  : "";
              })
              .filter(Boolean),
          ),
        ];
        const filtered =
          query === ""
            ? values
            : values.filter((v) =>
                v.toLowerCase().includes(query.toLowerCase()),
              );
        return filtered.map((v) => ({ label: v, value: v }));
      },
    [],
  );

  const fieldTypes = useMemo(
    (): TokenFieldType[] => [
      {
        id: "pattern-name",
        label: "Pattern Name",
        icon: Radio,
        description: "Filter by antenna pattern name",
        showLabelInToken: true,
        widget: {
          widgetType: "async-select",
          search: searchColumn("patternName"),
          debounceMs: 300,
        },
        color: {
          bg: "oklch(0.92 0.04 250)",
          text: "oklch(0.40 0.12 250)",
          border: "oklch(0.80 0.06 250)",
        },
      },
      {
        id: "hidden",
        label: "Hidden",
        icon: EyeOff,
        description: "Filter by visibility",
        showLabelInToken: true,
        widget: {
          widgetType: "select",
          options: [
            { label: "Yes", value: "yes" },
            { label: "No", value: "no" },
          ],
        },
        color: {
          bg: "oklch(0.92 0.02 60)",
          text: "oklch(0.45 0.08 60)",
          border: "oklch(0.82 0.04 60)",
        },
      },
      {
        id: "creation-date",
        label: "Creation Date",
        icon: Calendar,
        description: "Filter by creation date",
        showLabelInToken: true,
        widget: { widgetType: "date" },
        color: {
          bg: "oklch(0.92 0.04 160)",
          text: "oklch(0.40 0.10 160)",
          border: "oklch(0.80 0.06 160)",
        },
      },
      {
        id: "diagram-type",
        label: "Diagram Type",
        icon: BarChart3,
        description: "Filter by diagram type",
        showLabelInToken: true,
        widget: {
          widgetType: "select",
          options: [
            { label: "ADI", value: "ADI" },
            { label: "ENV", value: "ENV" },
            { label: "Basic", value: "Basic" },
          ],
        },
        color: {
          bg: "oklch(0.92 0.04 290)",
          text: "oklch(0.40 0.12 290)",
          border: "oklch(0.80 0.06 290)",
        },
      },
      {
        id: "antenna-model",
        label: "Antenna Model",
        icon: Cpu,
        description: "Filter by antenna model",
        showLabelInToken: true,
        widget: {
          widgetType: "async-select",
          search: searchColumn("antennaModel"),
          debounceMs: 300,
        },
        color: {
          bg: "oklch(0.92 0.04 30)",
          text: "oklch(0.40 0.12 30)",
          border: "oklch(0.80 0.06 30)",
        },
      },
      {
        id: "band-mhz",
        label: "Band MHz",
        icon: Signal,
        description: "Filter by band frequency",
        showLabelInToken: true,
        widget: {
          widgetType: "async-select",
          search: searchColumn("bandMHz"),
          debounceMs: 300,
        },
        color: {
          bg: "oklch(0.92 0.04 200)",
          text: "oklch(0.40 0.12 200)",
          border: "oklch(0.80 0.06 200)",
        },
      },
      {
        id: "frequency-mhz",
        label: "Frequency MHz",
        icon: Signal,
        description: "Filter by frequency",
        showLabelInToken: true,
        widget: {
          widgetType: "async-select",
          search: searchColumn("frequencyMHz"),
          debounceMs: 300,
        },
        color: {
          bg: "oklch(0.92 0.04 220)",
          text: "oklch(0.40 0.12 220)",
          border: "oklch(0.80 0.06 220)",
        },
      },
      {
        id: "gain-dbi",
        label: "Gain dBi",
        icon: Gauge,
        description: "Filter by gain value",
        showLabelInToken: true,
        widget: {
          widgetType: "number",
          min: 0,
          step: 0.1,
          placeholder: "e.g. 15.5",
        },
        color: {
          bg: "oklch(0.92 0.04 80)",
          text: "oklch(0.40 0.12 80)",
          border: "oklch(0.80 0.06 80)",
        },
      },
      {
        id: "pattern-creator",
        label: "Pattern Creator",
        icon: UserPen,
        description: "Filter by creator",
        showLabelInToken: true,
        widget: {
          widgetType: "async-select",
          search: searchColumn("patternCreator"),
          debounceMs: 300,
        },
        color: {
          bg: "oklch(0.92 0.04 330)",
          text: "oklch(0.40 0.12 330)",
          border: "oklch(0.80 0.06 330)",
        },
      },
      {
        id: "original-file",
        label: "Original File",
        icon: FileText,
        description: "Filter by source file name",
        showLabelInToken: true,
        widget: {
          widgetType: "async-select",
          search: searchColumn("originalFileName"),
          debounceMs: 300,
        },
        color: {
          bg: "oklch(0.92 0.04 120)",
          text: "oklch(0.40 0.12 120)",
          border: "oklch(0.80 0.06 120)",
        },
      },
      {
        id: "channel-type",
        label: "Channel Type",
        icon: Waypoints,
        description: "Filter by channel type",
        showLabelInToken: true,
        widget: {
          widgetType: "async-select",
          search: searchColumn("channelType"),
          debounceMs: 300,
        },
        color: {
          bg: "oklch(0.92 0.04 10)",
          text: "oklch(0.40 0.12 10)",
          border: "oklch(0.80 0.06 10)",
        },
      },
      {
        id: "version",
        label: "Version",
        icon: GitBranch,
        description: "Filter by version",
        showLabelInToken: true,
        widget: {
          widgetType: "async-select",
          search: searchColumn("version"),
          debounceMs: 300,
        },
        color: {
          bg: "oklch(0.92 0.04 270)",
          text: "oklch(0.40 0.12 270)",
          border: "oklch(0.80 0.06 270)",
        },
      },
      {
        id: "comments",
        label: "Comments",
        icon: MessageSquareText,
        description: "Filter by comment text",
        showLabelInToken: true,
        widget: {
          widgetType: "async-select",
          search: searchColumn("comments"),
          debounceMs: 300,
        },
        color: {
          bg: "oklch(0.92 0.02 0)",
          text: "oklch(0.45 0.08 0)",
          border: "oklch(0.82 0.04 0)",
        },
      },
    ],
    [searchColumn],
  );

  useChatFieldTypes(fieldTypes);

  const { setApplyFilters } = useChatPanel();
  const filterRef = useRef<DataTableFilterHandle | null>(null);

  useEffect(() => {
    setApplyFilters((filters: TokenFilter[]) => {
      const handle = filterRef.current;
      if (!handle) {
        return;
      }

      handle.setColumnFilters((prev: ColumnFiltersState) => {
        const next = [...prev];
        for (const filter of filters) {
          const filterType = COLUMN_FILTER_TYPES[filter.columnId];
          const existingIndex = next.findIndex((f) => f.id === filter.columnId);

          if (filterType === "multi-select") {
            const existing = existingIndex >= 0 ? next[existingIndex] : undefined;
            if (existing) {
              const currentValues = existing.value as string[];
              if (!currentValues.includes(filter.value)) {
                next[existingIndex] = {
                  ...existing,
                  value: [...currentValues, filter.value],
                };
              }
            } else {
              next.push({ id: filter.columnId, value: [filter.value] });
            }
          } else if (filterType === "number-range") {
            const num = Number(filter.value);
            const idx = next.findIndex((f) => f.id === filter.columnId);
            if (idx >= 0) {
              next.splice(idx, 1);
            }
            next.push({ id: filter.columnId, value: [num, num] });
          } else if (filterType === "date-range") {
            const idx = next.findIndex((f) => f.id === filter.columnId);
            if (idx >= 0) {
              next.splice(idx, 1);
            }
            next.push({
              id: filter.columnId,
              value: [filter.value, filter.value],
            });
          } else {
            // radio, select — replace
            const idx = next.findIndex((f) => f.id === filter.columnId);
            if (idx >= 0) {
              next.splice(idx, 1);
            }
            next.push({ id: filter.columnId, value: filter.value });
          }
        }
        return next;
      });
    });

    return () => {
      setApplyFilters(undefined);
    };
  }, [setApplyFilters]);

  function handleUpload(newPatterns: AntennaPattern[]) {
    createPatterns.mutate(newPatterns);
  }

  function handleAdd(pattern: AntennaPattern) {
    createPatterns.mutate([pattern]);
  }

  if (isLoading) {
    return (
      <PageShell onUpload={handleUpload}>
        <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
            Loading antenna patterns…
          </span>
        </div>
      </PageShell>
    );
  }

  if (error) {
    return (
      <PageShell onUpload={handleUpload}>
        <div className="flex h-64 flex-col items-center justify-center gap-1 text-sm">
          <span className="font-medium text-destructive">
            Failed to load antenna patterns
          </span>
          <span className="text-xs text-muted-foreground">
            Is the API server running?
          </span>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      onUpload={handleUpload}
      count={patterns.length}
    >
      <AntennaPatternTable
        data={patterns}
        onAdd={handleAdd}
        filterRef={filterRef}
      />
    </PageShell>
  );
}

interface PageShellProps {
  children: React.ReactNode;
  onUpload: (newPatterns: AntennaPattern[]) => void;
  count?: number;
}

function PageShell({ children, onUpload, count }: PageShellProps) {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 py-6">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Antenna Patterns
          </h1>
          {count !== undefined && (
            <span className="text-xs tabular-nums text-muted-foreground">
              {String(count)} {count === 1 ? "pattern" : "patterns"}
            </span>
          )}
        </div>
        <MsiUploadButton onUpload={onUpload} />
      </div>
      {children}
    </div>
  );
}
