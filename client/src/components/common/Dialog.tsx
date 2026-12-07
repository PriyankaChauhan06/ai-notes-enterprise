import type { ReactNode } from "react";
import { Button } from "../../components/common/index";

interface DialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  scrollable?: boolean;
  className?: string;
}

function Dialog({
  open,
  title,
  children,
  onClose,
  scrollable = false,
  className = "",
}: DialogProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        className={`flex w-full max-w-lg max-h-[80vh] min-h-[300px] flex-col rounded-2xl bg-white p-5 shadow-xl ${className}`}
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-4 flex shrink-0 items-center justify-between">
          <h2 className="text-xl font-semibold text-purple-900">{title}</h2>

          <Button
            type="button"
            onClick={onClose}
            variant="transparent"
            className="rounded-lg px-2 py-1 text-3xl text-gray-500"
            aria-label="Close dialog"
          >
            ×
          </Button>
        </div>

        {/* Content */}
        <div
          className={`min-h-0 flex-1 ${
            scrollable ? "scrollbar-none overflow-y-auto pr-1" : ""
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export default Dialog;
