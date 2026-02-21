import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { ActivityLogEntry } from "@/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Activity, Plus, Pencil, Trash2 } from "lucide-react"

const ACTION_CONFIG: Record<string, { label: string; icon: typeof Plus; color: string }> = {
    created: { label: "Created", icon: Plus, color: "text-green-600" },
    updated: { label: "Updated", icon: Pencil, color: "text-blue-600" },
    deleted: { label: "Deleted", icon: Trash2, color: "text-red-600" },
}

const ENTITY_LABELS: Record<string, string> = {
    audit: "Audit",
    finding: "Finding",
    non_conformity: "Non-Conformity",
    risk: "Risk",
    control: "Control",
    document: "Document",
    evidence: "Evidence",
    asset: "Asset",
    person: "Person",
    vendor: "Vendor",
}

function timeAgo(dateStr: string): string {
    const now = new Date()
    const date = new Date(dateStr)
    const diffMs = now.getTime() - date.getTime()
    const diffMin = Math.floor(diffMs / 60000)
    if (diffMin < 1) return "just now"
    if (diffMin < 60) return `${diffMin}m ago`
    const diffHr = Math.floor(diffMin / 60)
    if (diffHr < 24) return `${diffHr}h ago`
    const diffDay = Math.floor(diffHr / 24)
    if (diffDay < 7) return `${diffDay}d ago`
    return date.toLocaleDateString()
}

export function ActivityFeed() {
    const { data: entries, isLoading } = useQuery({
        queryKey: ["activity-feed"],
        queryFn: async () => {
            const res = await api.get<ActivityLogEntry[]>("/activity", { params: { limit: 10 } })
            return res.data
        },
        refetchInterval: 30000, // Refresh every 30s
    })

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-semibold">Recent Activity</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <p className="text-sm text-muted-foreground text-center py-4">Loading...</p>
                ) : !entries || entries.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                        No activity yet. Create an audit or log a finding to get started.
                    </p>
                ) : (
                    <div className="space-y-3">
                        {entries.map((entry) => {
                            const config = ACTION_CONFIG[entry.action] ?? ACTION_CONFIG.updated
                            const Icon = config.icon
                            const entityLabel = ENTITY_LABELS[entry.entity_type] ?? entry.entity_type

                            return (
                                <div key={entry.id} className="flex items-start gap-3">
                                    <div className={`mt-0.5 p-1 rounded ${config.color} bg-muted/50`}>
                                        <Icon className="h-3 w-3" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm leading-tight">
                                            <span className="font-medium">{config.label}</span>{" "}
                                            <Badge variant="outline" className="text-[10px] px-1 py-0 font-normal">
                                                {entityLabel}
                                            </Badge>{" "}
                                            <span className="text-muted-foreground truncate">{entry.entity_title}</span>
                                        </p>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            <span className="text-[11px] text-muted-foreground">{entry.user_email}</span>
                                            <span className="text-[11px] text-muted-foreground/60">{timeAgo(entry.created_at)}</span>
                                        </div>
                                        {entry.details && (
                                            <p className="text-[11px] text-muted-foreground mt-0.5">{entry.details}</p>
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
