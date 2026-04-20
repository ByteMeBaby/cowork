import { Upload } from "lucide-react";

export function FileDropOverlay() {
  return (
    <div
      role="presentation"
      aria-label="Drop MSI files to attach"
      className="bg-primary/10 border-primary pointer-events-none absolute inset-0 z-50 flex flex-col items-center justify-center gap-2 border-2 border-dashed backdrop-blur-sm"
    >
      <Upload className="text-primary size-8" />
      <p className="text-primary text-sm font-medium">
        Drop MSI files to attach
      </p>
    </div>
  );
}
