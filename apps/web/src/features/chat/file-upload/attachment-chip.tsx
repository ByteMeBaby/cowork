import { FileText, X } from "lucide-react";
import type { MsiAttachment } from "./file-upload";

interface AttachmentChipProps {
  attachment: MsiAttachment;
  onRemove: (id: string) => void;
}

export function AttachmentChip({ attachment, onRemove }: AttachmentChipProps) {
  return (
    <div className="bg-muted text-foreground border-border inline-flex max-w-full items-center gap-1.5 rounded-md border px-2 py-1 text-xs">
      <FileText className="size-3 shrink-0 opacity-70" />
      <span className="truncate">
        <span className="font-medium">{attachment.fileName}</span>
        {attachment.parsed.name !== "" && (
          <span className="text-muted-foreground">
            {" "}· {attachment.parsed.name}
          </span>
        )}
      </span>
      <button
        type="button"
        onClick={() => {
          onRemove(attachment.id);
        }}
        aria-label={`Remove ${attachment.fileName}`}
        className="hover:bg-accent ml-0.5 rounded-sm p-0.5"
      >
        <X className="size-3" />
      </button>
    </div>
  );
}
