import { useRef } from "react";
import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function StudioMediaDialog({ title, description, close, busy = false, wide = false, children }) {
  const trigger = useRef(null);
  return (
    <Dialog.Root open onOpenChange={open => { if (!open && !busy) close(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="studio-media-overlay" />
        <Dialog.Content className={"studio-media-dialog" + (wide ? " studio-media-dialog-wide" : "")}
          onOpenAutoFocus={() => { trigger.current = document.activeElement; }}
          onCloseAutoFocus={event => {
            event.preventDefault();
            const target = trigger.current?.isConnected ? trigger.current : document.getElementById("studio-main");
            target?.focus();
          }}
          onEscapeKeyDown={event => { if (busy) event.preventDefault(); }}
          onPointerDownOutside={event => { if (busy) event.preventDefault(); }}>
          <div className="studio-media-dialog-heading">
            <div>
              <Dialog.Title>{title}</Dialog.Title>
              <Dialog.Description>{description}</Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" type="button" aria-label="Close dialog" disabled={busy}>
                <X aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
