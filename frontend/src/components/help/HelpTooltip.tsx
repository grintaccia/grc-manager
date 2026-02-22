import { useState, useRef, useEffect } from "react"
import { HelpCircle } from "lucide-react"
import { useTranslation } from 'react-i18next'

interface HelpTooltipProps {
    text: string;
    className?: string;
}

export function HelpTooltip({ text, className = "" }: HelpTooltipProps) {
    const { t } = useTranslation()
    const [open, setOpen] = useState(false)
    const ref = useRef<HTMLDivElement>(null)

    // Close on click outside
    useEffect(() => {
        if (!open) return
        function handleClick(e: MouseEvent) {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setOpen(false)
            }
        }
        document.addEventListener("mousedown", handleClick)
        return () => document.removeEventListener("mousedown", handleClick)
    }, [open])

    // Close on Escape
    useEffect(() => {
        if (!open) return
        function handleKey(e: KeyboardEvent) {
            if (e.key === "Escape") setOpen(false)
        }
        document.addEventListener("keydown", handleKey)
        return () => document.removeEventListener("keydown", handleKey)
    }, [open])

    return (
        <div ref={ref} className={`relative inline-flex ${className}`}>
            <button
                type="button"
                onClick={() => setOpen(!open)}
                className="text-muted-foreground hover:text-foreground transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 rounded-full"
                aria-label={t('help.button')}
            >
                <HelpCircle className="h-4 w-4" />
            </button>
            {open && (
                <div className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 max-w-[calc(100vw-2rem)]">
                    <div className="bg-popover text-popover-foreground border rounded-lg shadow-lg p-3 text-xs leading-relaxed">
                        {text}
                    </div>
                    <div className="w-2 h-2 bg-popover border-b border-r rotate-45 absolute left-1/2 -translate-x-1/2 -bottom-1" />
                </div>
            )}
        </div>
    )
}
