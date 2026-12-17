"use client";

import Link from "@/components/link";
import { useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { mutate } from "@/lib/social";
import { actions, useDb } from "@/lib/store";
import { FormError } from "./ui";

const CATEGORIES = {
  spam: "Spam",
  harassment: "Acoso",
  sexual: "Contenido sexual",
  violence: "Violencia",
  malicious_link: "Enlace malicioso",
  bots: "Bots o cuentas falsas",
  other: "Otro",
};

type Target = { p_post?: string; p_comment?: string; p_message?: string; p_user?: string };

/** Menú "⋯": reportar y, según el caso, ocultar o bloquear. */
export function ActionsMenu({ target, authorId, hidePostId, onDelete }: { target: Target; authorId: string; hidePostId?: string; onDelete?: () => void }) {
  const db = useDb();
  const menu = useRef<HTMLDetailsElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [menuError, setMenuError] = useState<string | null>(null);

  if (db.ready && !db.meId) {
    return (
      <details className="relative ml-auto">
        <summary aria-label="Más opciones" className="grid size-8 cursor-pointer list-none place-items-center rounded-full text-muted hover:bg-subtle hover:text-ink">
          <MoreHorizontal className="size-4" />
        </summary>
        <div className="absolute right-0 z-20 w-56 rounded-xl border border-line bg-bg py-1 shadow-lg">
          <Link href="/entrar" className="block px-4 py-2 text-sm hover:bg-subtle">Entra para reportar o bloquear</Link>
        </div>
      </details>
    );
  }
  if (onDelete) {
    return (
      <details className="relative ml-auto">
        <summary aria-label="Más opciones" className="grid size-8 cursor-pointer list-none place-items-center rounded-full text-muted hover:bg-subtle hover:text-ink">
          <MoreHorizontal className="size-4" />
        </summary>
        <div className="absolute right-0 z-20 w-48 overflow-hidden rounded-xl border border-line bg-bg py-1 shadow-lg">
          <button type="button" className="block w-full px-4 py-2 text-left text-sm text-danger hover:bg-subtle" onClick={() => confirm("¿Borrar esta publicación?") && onDelete()}>
            Borrar publicación
          </button>
        </div>
      </details>
    );
  }
  if (!db.meId || db.pending || db.mustChangePassword || db.meId === authorId) return null;
  const item = "block w-full px-4 py-2 text-left text-sm hover:bg-subtle";
  const close = () => menu.current?.removeAttribute("open");

  return (
    <>
      <details ref={menu} className="relative ml-auto">
        <summary aria-label="Más opciones" className="grid size-8 cursor-pointer list-none place-items-center rounded-full text-muted hover:bg-subtle hover:text-ink">
          <MoreHorizontal className="size-4" />
        </summary>
        <div className="absolute right-0 z-20 w-48 overflow-hidden rounded-xl border border-line bg-bg py-1 shadow-lg">
          <button type="button" className={item} onClick={() => { close(); dialog.current?.showModal(); }}>Reportar</button>
          {hidePostId && (
            <button type="button" className={item} onClick={async () => { close(); setMenuError(await actions.toggleHide(hidePostId)); }}>Ocultar publicación</button>
          )}
          <button
            type="button"
            className={`${item} text-danger`}
            onClick={async () => {
              close();
              if (confirm("¿Bloquear esta cuenta? Dejarán de verse mutuamente.")) setMenuError(await actions.toggleBlock(authorId));
            }}
          >
            Bloquear cuenta
          </button>
        </div>
      </details>
      <FormError error={menuError} />

      <ReportDialog ref={dialog} target={target} />
    </>
  );
}

type ReportTarget = Target | { p_dm: string };

export function ReportDialog({ ref, target, note }: { ref: React.RefObject<HTMLDialogElement | null>; target: ReportTarget; note?: string }) {
  const [category, setCategory] = useState("spam");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const close = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      aria-label="Reportar"
      className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-line p-5 text-left text-ink backdrop:bg-ink/40"
      // Al cerrar queda listo para otro reporte.
      onClose={() => { setSent(false); setError(null); setReason(""); }}
    >
      {sent ? (
        <>
          <p role="status" className="text-sm">Reporte enviado. Gracias por avisar.</p>
          <button type="button" className="btn mt-4" onClick={close}>Cerrar</button>
        </>
      ) : (
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const err = await mutate("p_dm" in target ? "report_dm" : "report_target", { p_category: category, p_reason: reason.trim(), ...target });
            setError(err);
            setSent(!err);
          }}
        >
          <h2 className="font-semibold">Reportar</h2>
          {note && <p className="text-sm text-muted">{note}</p>}
          <select aria-label="Motivo" className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
            {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <textarea aria-label="Detalles" rows={3} maxLength={500} className="field" placeholder="Detalles (opcional)" value={reason} onChange={(e) => setReason(e.target.value)} />
          <FormError error={error} />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn" onClick={close}>Cancelar</button>
            <button className="btn btn-primary">Enviar</button>
          </div>
        </form>
      )}
    </dialog>
  );
}
