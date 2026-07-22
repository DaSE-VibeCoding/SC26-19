<template>
  <div>
    <PageHeader title="Articles" subtitle="Insights and analysis from the HuggingFace ecosystem" />

    <div class="articles-grid">
      <article v-for="article in articles" :key="article.id" class="article-card">
        <div class="article-header">
          <h3 class="article-title">{{ article.title }}</h3>
          <span class="article-date">{{ article.date }}</span>
        </div>
        <p class="article-excerpt">{{ article.excerpt }}</p>
        <div class="article-footer">
          <span class="article-tag" v-for="tag in article.tags" :key="tag">{{ tag }}</span>
          <a :href="article.link" target="_blank" class="article-link">
            Read more →
          </a>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import PageHeader from '../components/PageHeader.vue'

const articles = ref([
  {
    id: 1,
    title: '示例文章：HuggingFace 生态系统分析',
    date: '2026-03-19',
    excerpt: '这是一篇示例文章，展示如何在 OpenGauge 中展示自己的文章内容。你可以在这里分享对 HuggingFace 生态的深度分析、技术洞察等内容。',
    tags: ['Analysis', 'Ecosystem'],
    link: '#'
  },
  {
    id: 2,
    title: '示例文章：模型趋势观察',
    date: '2026-03-15',
    excerpt: '通过数据分析发现的模型发展趋势和热门方向。',
    tags: ['Models', 'Trends'],
    link: '#'
  },
])
</script>

<style scoped>
.articles-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
  gap: 24px;
}

.article-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 24px;
  transition: all 0.2s var(--ease);
}

.article-card:hover {
  border-color: var(--blue);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.1);
  transform: translateY(-2px);
}

.article-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 12px;
}

.article-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--text);
  margin: 0;
  line-height: 1.4;
}

.article-date {
  font-size: 12px;
  color: var(--text-tertiary);
  white-space: nowrap;
  flex-shrink: 0;
}

.article-excerpt {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.6;
  margin: 0 0 16px 0;
}

.article-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.article-tag {
  display: inline-block;
  padding: 4px 10px;
  background: var(--bg-secondary);
  border-radius: var(--radius-sm);
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
}

.article-link {
  font-size: 13px;
  font-weight: 600;
  color: var(--blue);
  text-decoration: none;
  transition: color 0.15s var(--ease);
  margin-left: auto;
}

.article-link:hover {
  color: #2563eb;
}
</style>
