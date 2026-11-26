import * as React from "react"

import { useToast } from "@/hooks/use-toast"
import {
  Toast,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"
import { cn } from "@/lib/utils"

const TOAST_DURATION_MS = 2500

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, variant, action, ...props }) {
        const directMessage =
          typeof description === "string" && description.trim()
            ? description.trim()
            : typeof title === "string"
              ? title.trim()
              : ""
        const isCopyMessage = /copié|copiée|copied/i.test(directMessage)
        const isEnglishCopy = /\bcopied\b/i.test(directMessage)
        const copyLabel = /code|ussd/i.test(directMessage)
          ? "Code"
          : /numéro|number/i.test(directMessage)
            ? (isEnglishCopy ? "Number" : "Numéro")
            : /lien|link/i.test(directMessage)
              ? (isEnglishCopy ? "Link" : "Lien")
              : ""
        const message = isCopyMessage
          ? `${copyLabel ? `${copyLabel} ` : ""}${isEnglishCopy ? "copied." : "copié."}`
          : /^solde insuffisant$/i.test(directMessage)
            ? "Votre solde est insuffisant pour effectuer cette opération."
            : directMessage.replace(/^solde insuffisant(?=[.,:])/i, "Votre solde est insuffisant")
        const actionElement =
          action && React.isValidElement(action)
            ? React.cloneElement(action as React.ReactElement<{ className?: string }>, {
                className: cn(
                  (action.props as { className?: string }).className,
                  "border-white/30 bg-white/10 text-white hover:bg-white/20"
                ),
              })
            : action

        return (
          <Toast
            key={id}
            variant={variant}
            duration={TOAST_DURATION_MS}
            className={cn(
              isCopyMessage
                ? "w-fit"
                : "w-[min(420px,calc(100vw-48px))]",
              "min-w-[188px] max-w-[calc(100vw-48px)] min-h-0 max-h-[calc(100dvh-48px)] flex-col items-center justify-center gap-0 rounded-[8px] border-0 bg-[rgba(12,12,12,0.72)] px-5 py-4 text-center text-white shadow-[0_8px_28px_rgba(0,0,0,0.2)] backdrop-blur-[1px] overflow-hidden",
              "data-[state=open]:slide-in-from-bottom-3 data-[state=closed]:slide-out-to-bottom-2 data-[state=closed]:fade-out-0 motion-reduce:animate-none motion-reduce:transition-none"
            )}
            {...props}
          >
            <div className="flex w-full min-w-0 flex-col items-center text-center">
              {message && (
                <ToastTitle
                  className="max-w-full break-words text-[16px] font-normal leading-[1.45] text-white"
                  style={isCopyMessage
                    ? { whiteSpace: "nowrap" }
                    : {
                        maxHeight: "4.35em",
                        overflowY: "auto",
                        overflowWrap: "anywhere",
                        whiteSpace: "normal",
                      }}
                >
                  {message}
                </ToastTitle>
              )}
              {actionElement && (
                <div className="mt-3 flex justify-end">
                  {actionElement}
                </div>
              )}
            </div>
          </Toast>
        )
      })}
      <ToastViewport className="top-1/2 bottom-auto left-1/2 right-auto w-fit max-w-[calc(100vw-48px)] -translate-x-1/2 -translate-y-1/2 gap-3 p-0" />
    </ToastProvider>
  )
}
