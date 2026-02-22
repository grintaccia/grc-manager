import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Search,
    Clock,
    ArrowLeft,
    BookOpen,
    CheckCircle2,
    AlertTriangle,
    Lightbulb,
    FileText,
    Link as LinkIcon,
} from 'lucide-react';
import { PageHelp } from '@/components/help/PageHelp';
import { useTranslation } from 'react-i18next';
import { getPageHelp } from '@/data/helpContent';
import {
    getArticles,
    getCategoryLabels,
    type ArticleCategory,
    type KBArticle,
    type ArticleSection,
} from '@/data/knowledgeBase';

// ── Helpers ─────────────────────────────────────────────────────────

function SectionBlock({ section }: { section: ArticleSection }) {
    const type = section.type ?? 'text';

    if (type === 'warning') {
        return (
            <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30 p-4">
                <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                    <div>
                        <h4 className="font-semibold text-amber-800 dark:text-amber-300 mb-1">{section.heading}</h4>
                        <p className="text-sm text-amber-700 dark:text-amber-400">{section.content}</p>
                    </div>
                </div>
            </div>
        );
    }

    if (type === 'tip') {
        return (
            <div className="rounded-lg border border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/30 p-4">
                <div className="flex items-start gap-3">
                    <Lightbulb className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                    <div>
                        <h4 className="font-semibold text-blue-800 dark:text-blue-300 mb-1">{section.heading}</h4>
                        <p className="text-sm text-blue-700 dark:text-blue-400">{section.content}</p>
                    </div>
                </div>
            </div>
        );
    }

    if (type === 'checklist') {
        return (
            <div>
                <h4 className="font-semibold text-foreground mb-2">{section.heading}</h4>
                {section.content && (
                    <p className="text-sm text-muted-foreground mb-2">{section.content}</p>
                )}
                <ul className="space-y-1.5">
                    {section.items?.map((item, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                            <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                            <span>{item}</span>
                        </li>
                    ))}
                </ul>
            </div>
        );
    }

    // Default: text
    return (
        <div>
            <h4 className="font-semibold text-foreground mb-2">{section.heading}</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">{section.content}</p>
        </div>
    );
}

function ArticleCard({
    article,
    onOpen,
}: {
    article: KBArticle;
    onOpen: (id: string) => void;
}) {
    const cat = getCategoryLabels()[article.category];
    return (
        <Card
            className="cursor-pointer transition-all hover:shadow-md hover:border-primary/30"
            onClick={() => onOpen(article.id)}
        >
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between mb-1">
                    <Badge className={`${cat.color} text-white text-xs`}>{cat.label}</Badge>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {article.readTime}
                    </span>
                </div>
                <CardTitle className="text-base leading-tight">{article.title}</CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-3">{article.summary}</p>
            </CardContent>
        </Card>
    );
}

function ArticleView({
    article,
    onBack,
    onNavigate,
}: {
    article: KBArticle;
    onBack: () => void;
    onNavigate: (id: string) => void;
}) {
    const { t } = useTranslation();
    const cat = getCategoryLabels()[article.category];
    const relatedArticles = article.relatedArticles
        ?.map((id) => getArticles().find((a) => a.id === id))
        .filter(Boolean) as KBArticle[] | undefined;

    return (
        <div className="space-y-6">
            <Button variant="ghost" size="sm" onClick={onBack} className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                {t('knowledgeBasePage.backToList')}
            </Button>

            <div>
                <div className="flex items-center gap-3 mb-3">
                    <Badge className={`${cat.color} text-white`}>{cat.label}</Badge>
                    <span className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        {article.readTime}
                    </span>
                </div>
                <h1 className="text-2xl font-bold text-foreground">{article.title}</h1>
                <p className="mt-2 text-muted-foreground">{article.summary}</p>
            </div>

            <div className="space-y-5">
                {article.sections.map((section, i) => (
                    <SectionBlock key={i} section={section} />
                ))}
            </div>

            {relatedArticles && relatedArticles.length > 0 && (
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                            <LinkIcon className="h-4 w-4" />
                            {t('knowledgeBasePage.relatedArticles')}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            {relatedArticles.map((related) => (
                                <button
                                    key={related.id}
                                    onClick={() => onNavigate(related.id)}
                                    className="flex items-center gap-2 text-sm text-primary hover:underline w-full text-left"
                                >
                                    <FileText className="h-3.5 w-3.5 shrink-0" />
                                    {related.title}
                                </button>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}

// ── Main Component ──────────────────────────────────────────────────

export default function KnowledgeBase() {
    const { t } = useTranslation();
    const [searchQuery, setSearchQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState<ArticleCategory | null>(null);
    const [openArticleId, setOpenArticleId] = useState<string | null>(null);

    const articles = getArticles();
    const categoryLabels = getCategoryLabels();
    const allCategories = Object.keys(categoryLabels) as ArticleCategory[];

    const filteredArticles = useMemo(() => {
        let result = articles;

        if (activeCategory) {
            result = result.filter((a) => a.category === activeCategory);
        }

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            result = result.filter(
                (a) =>
                    a.title.toLowerCase().includes(q) ||
                    a.summary.toLowerCase().includes(q)
            );
        }

        return result;
    }, [searchQuery, activeCategory]);

    const openArticle = openArticleId
        ? articles.find((a) => a.id === openArticleId) ?? null
        : null;

    // Count articles per category for the filter pills
    const categoryCounts = useMemo(() => {
        const counts: Record<string, number> = {};
        for (const cat of allCategories) {
            let pool = articles.filter((a) => a.category === cat);
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                pool = pool.filter(
                    (a) =>
                        a.title.toLowerCase().includes(q) ||
                        a.summary.toLowerCase().includes(q)
                );
            }
            counts[cat] = pool.length;
        }
        return counts;
    }, [searchQuery]);

    const handleNavigate = (id: string) => {
        setOpenArticleId(id);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // ── Article Detail View ──
    if (openArticle) {
        return (
            <div className="space-y-6">
                <ArticleView
                    article={openArticle}
                    onBack={() => setOpenArticleId(null)}
                    onNavigate={handleNavigate}
                />
            </div>
        );
    }

    // ── List View ──
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <BookOpen className="h-6 w-6" />
                        {t('knowledgeBasePage.title')}
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        {t('knowledgeBasePage.subtitle')}
                    </p>
                </div>
            </div>

            {getPageHelp().guide && <PageHelp pageKey="guide" content={getPageHelp().guide} />}

            {/* Search bar */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder={t('knowledgeBasePage.searchPlaceholder')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                />
            </div>

            {/* Category filter pills */}
            <div className="flex flex-wrap gap-2">
                <Button
                    variant={activeCategory === null ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setActiveCategory(null)}
                >
                    {t('knowledgeBasePage.all', { count: articles.length })}
                </Button>
                {allCategories.map((cat) => {
                    const info = categoryLabels[cat];
                    const count = categoryCounts[cat] ?? 0;
                    return (
                        <Button
                            key={cat}
                            variant={activeCategory === cat ? 'default' : 'outline'}
                            size="sm"
                            onClick={() =>
                                setActiveCategory(activeCategory === cat ? null : cat)
                            }
                            className="gap-1.5"
                        >
                            <span
                                className={`inline-block h-2 w-2 rounded-full ${info.color}`}
                            />
                            {info.label} ({count})
                        </Button>
                    );
                })}
            </div>

            {/* Category description when filtered */}
            {activeCategory && (
                <p className="text-sm text-muted-foreground italic">
                    {categoryLabels[activeCategory].description}
                </p>
            )}

            {/* Article grid */}
            {filteredArticles.length === 0 ? (
                <Card>
                    <CardContent className="py-12 text-center text-muted-foreground">
                        <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-50" />
                        <p className="font-medium">{t('knowledgeBasePage.noResults')}</p>
                        <p className="text-sm mt-1">{t('knowledgeBasePage.noResultsHint')}</p>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {filteredArticles.map((article) => (
                        <ArticleCard
                            key={article.id}
                            article={article}
                            onOpen={handleNavigate}
                        />
                    ))}
                </div>
            )}

            {/* Stats footer */}
            <div className="text-center text-xs text-muted-foreground pt-4 border-t">
                {t('knowledgeBasePage.statsFooter', { articles: articles.length, categories: allCategories.length })}
            </div>
        </div>
    );
}
