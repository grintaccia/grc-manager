import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Server, RefreshCw, CheckCircle2, AlertCircle } from "lucide-react"
import { toast } from "sonner"

interface Integration {
    id: number
    provider: string
    status: string
    last_sync_at: string
}

export default function Integrations() {
    const queryClient = useQueryClient()
    const { data: integrations, isLoading } = useQuery({
        queryKey: ["integrations"],
        queryFn: async () => {
            const res = await api.get<Integration[]>("/integrations")
            return res.data
        }
    })

    const syncMutation = useMutation({
        mutationFn: async (provider: string) => {
            const res = await api.post<any>(`/integrations/${provider}/sync`)
            return res.data
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ["integrations"] })
            toast.success(`Synced ${data.assets_synced} assets and ${data.evidence_collected} evidence`)
        },
        onError: () => {
            toast.error("Sync failed")
        }
    })

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-2">
                <h2 className="text-3xl font-bold tracking-tight">Integrations</h2>
                <p className="text-muted-foreground">Automate evidence collection and asset discovery from external systems.</p>
            </div>

            {isLoading && <div className="p-8">Loading integrations...</div>}

            {!isLoading && (!integrations || integrations.length === 0) && (
                <Card>
                    <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                        <Server className="h-12 w-12 text-muted-foreground/50 mb-4" />
                        <h3 className="text-lg font-semibold mb-1">No integrations configured</h3>
                        <p className="text-sm text-muted-foreground max-w-md">
                            Integrations with external systems (Google Workspace, GitHub, AWS) can be configured to automate evidence collection and asset discovery.
                        </p>
                    </CardContent>
                </Card>
            )}

            {integrations && integrations.length > 0 && (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {integrations.map(item => (
                    <Card key={item.provider} className="flex flex-col">
                        <CardHeader>
                            <div className="flex items-center justify-between mb-2">
                                <div className="p-2 bg-primary/10 rounded-lg">
                                    <Server className="h-6 w-6 text-primary" />
                                </div>
                                {item.status === 'healthy' && <CheckCircle2 className="h-5 w-5 text-green-500" />}
                                {item.status === 'failed' && <AlertCircle className="h-5 w-5 text-red-500" />}
                            </div>
                            <CardTitle className="capitalize text-xl">{item.provider}</CardTitle>
                            <CardDescription className="min-h-[40px]">
                                {item.status === 'not_configured'
                                    ? 'Connect to automate evidence collection'
                                    : `Last synchronized: ${item.last_sync_at ? new Date(item.last_sync_at).toLocaleString() : 'Never'}`}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="mt-auto pt-4 flex items-center justify-between border-t bg-muted/30 rounded-b-xl">
                            <Badge variant={item.status === 'healthy' ? 'success' : 'secondary'} className="capitalize">
                                {item.status.replace('_', ' ')}
                            </Badge>
                            <Button
                                variant="default"
                                size="sm"
                                disabled={syncMutation.isPending}
                                onClick={() => syncMutation.mutate(item.provider)}
                                className="gap-2"
                            >
                                <RefreshCw className={`h-4 w-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
                                Sync Now
                            </Button>
                        </CardContent>
                    </Card>
                ))}
            </div>
            )}
        </div>
    )
}
