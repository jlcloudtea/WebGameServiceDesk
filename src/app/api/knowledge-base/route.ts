import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/knowledge-base?q=search&category=PRINTER_ISSUE — Search KB articles
export async function GET(request: NextRequest) {
  try {
    const q = request.nextUrl.searchParams.get('q') || ''
    const category = request.nextUrl.searchParams.get('category')

    if (q.trim() || category) {
      // When there's a search query or category filter, use a combined approach
      const where: Record<string, unknown> = { isPublished: true }

      if (category && !q.trim()) {
        where.category = category
      }

      if (q.trim() && !category) {
        where.OR = [
          { title: { contains: q } },
          { keywords: { contains: q } },
          { content: { contains: q } },
        ]
      }

      if (q.trim() && category) {
        where.OR = [
          { title: { contains: q }, category },
          { keywords: { contains: q }, category },
          { content: { contains: q }, category },
        ]
      }

      const articles = await db.knowledgeBaseArticle.findMany({
        where,
        orderBy: { title: 'asc' },
        take: 20,
      })

      return NextResponse.json(articles)
    }

    // No search query — return all articles
    const articles = await db.knowledgeBaseArticle.findMany({
      where: { isPublished: true },
      orderBy: { title: 'asc' },
      take: 20,
    })

    return NextResponse.json(articles)
  } catch (error) {
    console.error('Error fetching knowledge base:', error)
    return NextResponse.json({ error: 'Failed to fetch articles' }, { status: 500 })
  }
}
