import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { HelpCircle, ChevronDown, ChevronUp, X } from "lucide-react"
import { useTranslation } from 'react-i18next'
import { PageHelpContent } from "@/data/helpContent"

interface PageHelpProps {
    content: PageHelpContent;
    pageKey: string;
}

const STORAGE_KEY = "grc-help-dismissed"

function getDismissed(): Record<string, boolean> {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}")
    } catch {
        return {}
    }
}

function setDismissed(pageKey: string, dismissed: boolean) {
    const current = getDismissed()
    current[pageKey] = dismissed
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current))
}

export function PageHelp({ content, pageKey }: PageHelpProps) {
    const { t } = useTranslation()
    const [visible, setVisible] = useState(false)
    const [expanded, setExpanded] = useState(false)

    useEffect(() => {
        const dismissed = getDismissed()
        // Show if not previously dismissed
        setVisible(!dismissed[pageKey])
    }, [pageKey])

    function handleDismiss() {
        setVisible(false)
        setDismissed(pageKey, true)
    }

    function handleShow() {
        setVisible(true)
        setExpanded(true)
        setDismissed(pageKey, false)
    }

    if (!visible) {
        return (
            <Button
                variant="ghost"
                size="sm"
                onClick={handleShow}
                className="text-muted-foreground hover:text-foreground gap-1.5 h-7 text-xs"
            >
                <HelpCircle className="h-3.5 w-3.5" />
                {t('help.button')}
            </Button>
        )
    }

    return (
        <Card className="border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20">
            <CardContent className="py-3 px-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                        <HelpCircle className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                                <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-100">
                                    {content.title}
                                </h4>
                                {content.isoRef && (
                                    <span className="text-[10px] text-blue-500 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/50 px-1.5 py-0.5 rounded font-mono">
                                        {content.isoRef}
                                    </span>
                                )}
                            </div>
                            {expanded && (
                                <div className="mt-2 space-y-2">
                                    <p className="text-xs text-blue-800 dark:text-blue-200 leading-relaxed">
                                        {content.description}
                                    </p>
                                    <ul className="space-y-1">
                                        {content.tips.map((tip, i) => (
                                            <li
                                                key={i}
                                                className="flex gap-2 text-xs text-blue-700 dark:text-blue-300"
                                            >
                                                <span className="text-blue-400 flex-shrink-0">&#9679;</span>
                                                <span>{tip}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setExpanded(!expanded)}
                            className="h-6 w-6 text-blue-400 hover:text-blue-600"
                        >
                            {expanded ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                            )}
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={handleDismiss}
                            className="h-6 w-6 text-blue-400 hover:text-blue-600"
                        >
                            <X className="h-3.5 w-3.5" />
                        </Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
