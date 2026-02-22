// Wrapper that selects the correct locale for knowledge base content
import i18next from 'i18next'
import { articles as articlesIT, categoryLabels as categoryLabelsIT } from './knowledgeBase.it'
import { articles as articlesEN, categoryLabels as categoryLabelsEN } from './knowledgeBase.en'

export type { ArticleCategory, KBArticle, ArticleSection } from './knowledgeBase.it'

export function getArticles() {
    return i18next.language?.startsWith('en') ? articlesEN : articlesIT
}

export function getCategoryLabels() {
    return i18next.language?.startsWith('en') ? categoryLabelsEN : categoryLabelsIT
}
