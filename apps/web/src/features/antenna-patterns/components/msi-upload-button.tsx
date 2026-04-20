import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import type { AntennaPattern } from "../types";
import { parseMsiFile, msiToAntennaPattern } from "../msi-parser";

interface MsiUploadButtonProps {
  onUpload: (patterns: AntennaPattern[]) => void;
}

export function MsiUploadButton({ onUpload }: MsiUploadButtonProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [failedFiles, setFailedFiles] = useState<string[]>([]);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (!files || files.length === 0) {
      return;
    }

    const patterns: AntennaPattern[] = [];
    const failed: string[] = [];

    for (const file of files) {
      try {
        const buffer = await file.arrayBuffer();
        const decoder = new TextDecoder("windows-1252");
        const content = decoder.decode(buffer);
        const parsed = parseMsiFile(content);
        const pattern = msiToAntennaPattern(parsed, file.name);
        patterns.push(pattern);
      } catch {
        failed.push(file.name);
      }
    }

    // Reset the input so the same file can be re-uploaded
    event.target.value = "";
    setFailedFiles(failed);

    if (patterns.length > 0) {
      onUpload(patterns);
    }
  }

  return (
    <>
      <div className="flex items-center gap-2">
        {failedFiles.length > 0 && (
          <span className="text-xs text-destructive">
            Failed to parse: {failedFiles.join(", ")}
          </span>
        )}
        <Button
          variant="default"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="size-3.5" strokeWidth={2.25} />
          Import MSI
        </Button>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept=".msi"
        multiple
        hidden
        onChange={(e) => void handleFileChange(e)}
      />
    </>
  );
}
