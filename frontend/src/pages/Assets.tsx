import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Package, Plus, Trash2, PenSquare } from "lucide-react"
import { AssetDialog } from "@/components/assets/AssetDialog"
import { Asset } from "@/types"
import { toast } from "sonner"
import { PageHelp } from "@/components/help/PageHelp"
import { getPageHelp } from "@/data/helpContent"

export default function Assets() {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const [dialogOpen, setDialogOpen] = useState(false)
    const [selectedAsset, setSelectedAsset] = useState<Asset | undefined>(undefined)
    const [assetToDelete, setAssetToDelete] = useState<number | null>(null)

    const { data: assets, isLoading } = useQuery({
        queryKey: ["assets"],
        queryFn: async () => {
            const res = await api.get<Asset[]>("/assets")
            return res.data
        }
    })

    const createMutation = useMutation({
        mutationFn: async (newAsset: any) => {
            const res = await api.post<Asset>("/assets", newAsset)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["assets"] })
            setDialogOpen(false)
            toast.success(t('assets.toast.created'))
        },
        onError: () => {
            toast.error(t('assets.toast.createError'))
        }
    })

    const updateMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: any }) => {
            const res = await api.put<Asset>(`/assets/${id}`, data)
            return res.data
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["assets"] })
            setDialogOpen(false)
            toast.success(t('assets.toast.updated'))
        },
        onError: () => {
            toast.error(t('assets.toast.updateError'))
        }
    })

    const deleteMutation = useMutation({
        mutationFn: async (assetId: number) => {
            await api.delete(`/assets/${assetId}`)
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["assets"] })
            setAssetToDelete(null)
            toast.success(t('assets.toast.deleted'))
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.detail || t('assets.toast.deleteError'))
            setAssetToDelete(null)
        }
    })

    const handleSave = (values: any) => {
        if (selectedAsset) {
            updateMutation.mutate({ id: selectedAsset!.id, data: values })
        } else {
            createMutation.mutate(values)
        }
    }

    const handleDelete = (assetId: number, event: React.MouseEvent) => {
        event.stopPropagation()
        event.preventDefault()
        setAssetToDelete(assetId)
    }

    const confirmDelete = () => {
        if (assetToDelete !== null) {
            deleteMutation.mutate(assetToDelete)
        }
    }

    const cancelDelete = () => {
        setAssetToDelete(null)
    }

    const openCreateDialog = () => {
        setSelectedAsset(undefined)
        setDialogOpen(true)
    }

    const openEditDialog = (asset: Asset) => {
        setSelectedAsset(asset)
        setDialogOpen(true)
    }

    const assetTypeBadgeClass: Record<string, string> = {
        DATA: 'bg-blue-500 hover:bg-blue-500',
        HARDWARE: 'bg-gray-500 hover:bg-gray-500',
        SOFTWARE: 'bg-green-500 hover:bg-green-500',
        PEOPLE: 'bg-purple-500 hover:bg-purple-500',
        SERVICE: 'bg-orange-500 hover:bg-orange-500',
        VENDOR: 'bg-yellow-500 hover:bg-yellow-500',
        LOCATION: 'bg-red-500 hover:bg-red-500',
    }

    const getAssetTypeColor = (type: string) => {
        const colors: Record<string, string> = {
            DATA: 'bg-blue-500',
            HARDWARE: 'bg-gray-500',
            SOFTWARE: 'bg-green-500',
            PEOPLE: 'bg-purple-500',
            SERVICE: 'bg-orange-500',
            VENDOR: 'bg-yellow-500',
            LOCATION: 'bg-red-500',
        }
        return colors[type] || 'bg-gray-500'
    }

    const getCIAScore = (confidentiality: number, integrity: number, availability: number) => {
        return Math.round((confidentiality + integrity + availability) / 3 * 10) / 10
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold tracking-tight">{t('assets.title')}</h2>
                <Button onClick={openCreateDialog}>
                    <Plus className="mr-2 h-4 w-4" />
                    {t('assets.addAsset')}
                </Button>
            </div>

            <PageHelp content={getPageHelp().assets} pageKey="assets" />

            <div className="grid gap-4 md:grid-cols-3">
                {isLoading && <div>{t('assets.loading')}</div>}
                {assets?.map(asset => (
                    <Card key={asset.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => openEditDialog(asset)}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <div className="flex-1 mr-2">
                                <div className="flex items-center justify-between">
                                    <Badge className={`${assetTypeBadgeClass[asset.type] || 'bg-gray-500 hover:bg-gray-500'} text-white border-0 text-[10px]`}>
                                        {asset.type}
                                    </Badge>
                                    <div className="flex items-center gap-1">
                                        <PenSquare className="h-3 w-3 text-muted-foreground opacity-50" />
                                        <button
                                            onClick={(e) => handleDelete(asset.id, e)}
                                            className="p-0 hover:bg-transparent border-0 bg-transparent cursor-pointer"
                                            type="button"
                                        >
                                            <Trash2 className="h-3 w-3 text-red-500 opacity-70 hover:opacity-100 transition-opacity" />
                                        </button>
                                    </div>
                                </div>
                                <CardTitle className="text-sm font-medium line-clamp-1 mt-1" title={asset.name}>
                                    {asset.name}
                                </CardTitle>
                            </div>
                            <Package className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="mt-2 flex items-center justify-between">
                                <div className="text-2xl font-bold">{getCIAScore(asset.confidentiality, asset.integrity, asset.availability)}</div>
                                <Badge variant="outline">{t('assets.ciaScore')}</Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                                {asset.description || t('assets.noDescription')}
                            </p>
                            <div className="mt-4 flex gap-2 text-xs text-muted-foreground">
                                <div className="flex flex-col">
                                    <span className="font-semibold">C</span>
                                    <span>{asset.confidentiality}</span>
                                </div>
                                <div className="flex flex-col">
                                    <span className="font-semibold">I</span>
                                    <span>{asset.integrity}</span>
                                </div>
                                <div className="flex flex-col">
                                    <span className="font-semibold">A</span>
                                    <span>{asset.availability}</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
                {!isLoading && assets?.length === 0 && (
                    <div className="col-span-3 text-center p-8 border-2 border-dashed rounded-lg text-muted-foreground">
                        {t('assets.empty')}
                    </div>
                )}
            </div>

            {dialogOpen && (
                <AssetDialog
                    open={dialogOpen}
                    onOpenChange={setDialogOpen}
                    asset={selectedAsset}
                    onSubmit={handleSave}
                    isLoading={createMutation.isPending || updateMutation.isPending}
                />
            )}

            {assetToDelete !== null && (
                <Dialog open={assetToDelete !== null} onOpenChange={(open: boolean) => !open && cancelDelete()}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{t('assets.deleteDialog.title')}</DialogTitle>
                            <DialogDescription>
                                {t('assets.deleteDialog.message')}
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button variant="outline" onClick={cancelDelete}>
                                {t('common.actions.cancel')}
                            </Button>
                            <Button variant="destructive" onClick={confirmDelete} disabled={deleteMutation.isPending}>
                                {deleteMutation.isPending ? t('common.states.deleting') : t('common.actions.delete')}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    )
}
