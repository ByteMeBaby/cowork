import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import {
  COMBINE_OPERATIONS,
  type CombineOperation,
  combinePatterns,
  combineRadiationData,
  defaultCombineComments,
  defaultCombineName,
} from "../combine-patterns";
import type { AntennaPattern } from "../types";
import { PolarChart } from "./polar-chart";

interface CombineDialogProps {
  patterns: [AntennaPattern, AntennaPattern];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (combined: AntennaPattern) => void;
}

export function CombineDialog({
  patterns,
  open,
  onOpenChange,
  onConfirm,
}: CombineDialogProps) {
  const [pattern1, pattern2] = patterns;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Remount the body when the dialog opens so its internal state resets
          without needing a setState-in-effect dance. */}
      {open && (
        <CombineDialogBody
          key={`${pattern1.id}:${pattern2.id}`}
          pattern1={pattern1}
          pattern2={pattern2}
          onCancel={() => {
            onOpenChange(false);
          }}
          onConfirm={onConfirm}
        />
      )}
    </Dialog>
  );
}

interface CombineDialogBodyProps {
  pattern1: AntennaPattern;
  pattern2: AntennaPattern;
  onCancel: () => void;
  onConfirm: (combined: AntennaPattern) => void;
}

function CombineDialogBody({
  pattern1,
  pattern2,
  onCancel,
  onConfirm,
}: CombineDialogBodyProps) {
  const [operation, setOperation] = useState<CombineOperation>("envelope");
  const [name, setName] = useState<string>(() =>
    defaultCombineName(pattern1, pattern2, "envelope"),
  );
  const [comments, setComments] = useState<string>(() =>
    defaultCombineComments(pattern1, pattern2, "envelope"),
  );
  const [nameEdited, setNameEdited] = useState(false);
  const [commentsEdited, setCommentsEdited] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // When the operation changes, refresh the name/comments unless the user
  // has manually edited them.
  function handleOperationChange(next: CombineOperation) {
    setOperation(next);
    if (!nameEdited) {
      setName(defaultCombineName(pattern1, pattern2, next));
    }
    if (!commentsEdited) {
      setComments(defaultCombineComments(pattern1, pattern2, next));
    }
  }

  const horizontalPreview = useMemo(() => {
    if (!pattern1.horizontalPattern || !pattern2.horizontalPattern) {
      return undefined;
    }
    return combineRadiationData(
      pattern1.horizontalPattern,
      pattern2.horizontalPattern,
      operation,
    );
  }, [pattern1.horizontalPattern, pattern2.horizontalPattern, operation]);

  const verticalPreview = useMemo(() => {
    if (!pattern1.verticalPattern || !pattern2.verticalPattern) {
      return undefined;
    }
    return combineRadiationData(
      pattern1.verticalPattern,
      pattern2.verticalPattern,
      operation,
    );
  }, [pattern1.verticalPattern, pattern2.verticalPattern, operation]);

  const canSave = name.trim().length > 0 && !submitting;

  function handleSave() {
    if (!canSave) {
      return;
    }
    setSubmitting(true);
    const combined = combinePatterns(pattern1, pattern2, {
      operation,
      patternName: name.trim(),
      comments,
    });
    onConfirm(combined);
  }

  return (
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>
            Combine: {pattern1.patternName} + {pattern2.patternName}
          </DialogTitle>
          <DialogDescription>
            Pick an operation, preview the result, and save it as a new
            pattern in your library.
          </DialogDescription>
        </DialogHeader>

        <fieldset className="space-y-2">
          <legend className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Operation
          </legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {COMBINE_OPERATIONS.map((op) => {
              const checked = operation === op.value;
              return (
                <label
                  key={op.value}
                  className={`flex cursor-pointer flex-col gap-1 rounded-lg border p-3 transition-colors ${
                    checked
                      ? "border-primary bg-primary-soft"
                      : "border-border bg-card hover:bg-surface-2"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="combine-operation"
                      value={op.value}
                      checked={checked}
                      onChange={() => {
                        handleOperationChange(op.value);
                      }}
                      className="accent-primary"
                    />
                    <span className="text-sm font-medium text-foreground">
                      {op.label}
                    </span>
                  </span>
                  <span className="pl-5 text-xs text-muted-foreground">
                    {op.description}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="flex flex-col items-center gap-2">
            {horizontalPreview &&
            pattern1.horizontalPattern &&
            pattern2.horizontalPattern ? (
              <PolarChart
                label="Horizontal combine preview"
                series={[
                  {
                    name: pattern1.patternName,
                    color: "var(--chart-1)",
                    points: pattern1.horizontalPattern,
                  },
                  {
                    name: pattern2.patternName,
                    color: "var(--chart-2)",
                    points: pattern2.horizontalPattern,
                  },
                  {
                    name: "Combined",
                    color: "var(--primary)",
                    points: horizontalPreview,
                  },
                ]}
              />
            ) : (
              <PreviewPlaceholder label="Horizontal combine preview" />
            )}
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Horizontal
            </span>
          </div>
          <div className="flex flex-col items-center gap-2">
            {verticalPreview &&
            pattern1.verticalPattern &&
            pattern2.verticalPattern ? (
              <PolarChart
                label="Vertical combine preview"
                series={[
                  {
                    name: pattern1.patternName,
                    color: "var(--chart-1)",
                    points: pattern1.verticalPattern,
                  },
                  {
                    name: pattern2.patternName,
                    color: "var(--chart-2)",
                    points: pattern2.verticalPattern,
                  },
                  {
                    name: "Combined",
                    color: "var(--primary)",
                    points: verticalPreview,
                  },
                ]}
              />
            ) : (
              <PreviewPlaceholder label="Vertical combine preview" />
            )}
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Vertical
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label
              htmlFor="combine-name"
              className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
            >
              New pattern name
            </label>
            <Input
              id="combine-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setNameEdited(true);
              }}
              placeholder="Pattern name"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="combine-comments"
              className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Comments
            </label>
            <textarea
              id="combine-comments"
              value={comments}
              onChange={(e) => {
                setComments(e.target.value);
                setCommentsEdited(true);
              }}
              rows={2}
              className="border-input bg-card flex w-full rounded-md border px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>

      <DialogFooter className="gap-2 sm:gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={!canSave}>
          Save pattern
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

function PreviewPlaceholder({ label }: { label: string }) {
  return (
    <div
      role="img"
      aria-label={`${label} (no data)`}
      className="flex aspect-square w-full max-w-md items-center justify-center rounded-lg border border-dashed border-border bg-surface-2/40 text-xs text-muted-foreground"
    >
      No data
    </div>
  );
}
