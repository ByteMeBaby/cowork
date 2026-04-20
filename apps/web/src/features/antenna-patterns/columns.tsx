import type { ColumnDef, FilterFn, Row } from "@tanstack/react-table";
import type { AntennaPattern, DiagramType } from "./types";
import { ColumnHeader } from "./components/column-header";
import { DiagramTypeChip } from "./components/diagram-type-chip";

function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = date.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

const booleanFilter: FilterFn<AntennaPattern> = (
  row: Row<AntennaPattern>,
  columnId: string,
  filterValue: string,
) => {
  if (!filterValue || filterValue === "all") {
    return true;
  }
  const val = row.getValue<boolean>(columnId);
  return filterValue === "yes" ? val : !val;
};

const numberRangeFilter: FilterFn<AntennaPattern> = (
  row: Row<AntennaPattern>,
  columnId: string,
  filterValue: [number?, number?],
) => {
  const val = row.getValue<number>(columnId);
  const [min, max] = filterValue;
  if (min !== undefined && val < min) {
    return false;
  }
  if (max !== undefined && val > max) {
    return false;
  }
  return true;
};

const dateRangeFilter: FilterFn<AntennaPattern> = (
  row: Row<AntennaPattern>,
  columnId: string,
  filterValue: [string?, string?],
) => {
  const cellValue = row.getValue<string>(columnId);
  const [from, to] = filterValue;
  if (from && cellValue < from) {
    return false;
  }
  if (to && cellValue > to) {
    return false;
  }
  return true;
};

const multiSelectFilter: FilterFn<AntennaPattern> = (
  row: Row<AntennaPattern>,
  columnId: string,
  filterValue: string[],
) => {
  if (filterValue.length === 0) {
    return true;
  }
  const cellValue = String(row.getValue(columnId)).toLowerCase();
  return filterValue.some((v) => cellValue.includes(v.toLowerCase()));
};

export type FilterType =
  | "radio"
  | "select"
  | "number-range"
  | "date-range"
  | "multi-select"
  | "none";

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    filterType?: FilterType;
    filterOptions?: string[];
    filterTitle?: string;
  }
}

export function getColumns(): ColumnDef<AntennaPattern>[] {
  return [
    {
      accessorKey: "hidden",
      header: ({ column }) => <ColumnHeader column={column} title="Hidden" />,
      cell: ({ row }) => (row.getValue("hidden") ? "Yes" : "No"),
      filterFn: booleanFilter,
      meta: {
        filterType: "radio",
        filterOptions: ["All", "Yes", "No"],
        filterTitle: "Hidden",
      },
    },
    {
      accessorKey: "creationDate",
      header: ({ column }) => (
        <ColumnHeader column={column} title="Creation date" />
      ),
      cell: ({ row }) => formatDate(row.getValue<string>("creationDate")),
      filterFn: dateRangeFilter,
      meta: { filterType: "date-range", filterTitle: "Creation date" },
    },
    {
      accessorKey: "patternName",
      header: ({ column }) => (
        <ColumnHeader column={column} title="Pattern name" />
      ),
      filterFn: multiSelectFilter,
      meta: { filterType: "multi-select", filterTitle: "Pattern name" },
    },
    {
      accessorKey: "diagramType",
      header: ({ column }) => (
        <ColumnHeader column={column} title="Diagram type" />
      ),
      cell: ({ row }) => (
        <DiagramTypeChip type={row.getValue<DiagramType>("diagramType")} />
      ),
      meta: {
        filterType: "select",
        filterOptions: ["ADI", "ENV", "Basic"],
        filterTitle: "Diagram type",
      },
    },
    {
      accessorKey: "antennaModel",
      header: ({ column }) => (
        <ColumnHeader column={column} title="Antenna Model" />
      ),
      filterFn: multiSelectFilter,
      meta: { filterType: "multi-select", filterTitle: "Antenna Model" },
    },
    {
      accessorKey: "bandMHz",
      header: ({ column }) => <ColumnHeader column={column} title="Band MHz" />,
      filterFn: multiSelectFilter,
      meta: { filterType: "multi-select", filterTitle: "Band MHz" },
    },
    {
      accessorKey: "frequencyMHz",
      header: ({ column }) => (
        <ColumnHeader column={column} title="Frequency MHz" />
      ),
      filterFn: multiSelectFilter,
      meta: { filterType: "multi-select", filterTitle: "Frequency MHz" },
    },
    {
      accessorKey: "gainDbi",
      header: ({ column }) => <ColumnHeader column={column} title="Gain dBi" />,
      cell: ({ row }) => row.getValue<number>("gainDbi").toFixed(2),
      filterFn: numberRangeFilter,
      meta: { filterType: "number-range", filterTitle: "Gain dBi" },
    },
    {
      accessorKey: "electricTiltExtracted",
      header: ({ column }) => (
        <ColumnHeader column={column} title="Electric tilt extracted" />
      ),
      enableColumnFilter: false,
      meta: { filterType: "none" },
    },
    {
      accessorKey: "electricTiltCalc",
      header: ({ column }) => (
        <ColumnHeader column={column} title="Electric tilt calc" />
      ),
      enableColumnFilter: false,
      meta: { filterType: "none" },
    },
    {
      accessorKey: "patternCreator",
      header: ({ column }) => (
        <ColumnHeader column={column} title="Pattern creator" />
      ),
      filterFn: multiSelectFilter,
      meta: { filterType: "multi-select", filterTitle: "Pattern creator" },
    },
    {
      accessorKey: "originalFileName",
      header: ({ column }) => (
        <ColumnHeader column={column} title="Original file name" />
      ),
      filterFn: multiSelectFilter,
      meta: { filterType: "multi-select", filterTitle: "Original file name" },
    },
    {
      accessorKey: "channelType",
      header: ({ column }) => (
        <ColumnHeader column={column} title="Channel type" />
      ),
      filterFn: multiSelectFilter,
      meta: { filterType: "multi-select", filterTitle: "Channel type" },
    },
    {
      accessorKey: "version",
      header: ({ column }) => <ColumnHeader column={column} title="Version" />,
      filterFn: multiSelectFilter,
      meta: { filterType: "multi-select", filterTitle: "Version" },
    },
    {
      accessorKey: "comments",
      header: ({ column }) => <ColumnHeader column={column} title="Comments" />,
      filterFn: multiSelectFilter,
      meta: { filterType: "multi-select", filterTitle: "Comments" },
    },
  ];
}
