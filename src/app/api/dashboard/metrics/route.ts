import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const datePreset = searchParams.get('datePreset') || 'last_30d';
    const pageId = searchParams.get('pageId');
    const adAccountId = searchParams.get('adAccountId');

    const metrics = {
      pageMetrics: [] as any[],
      adMetrics: [] as any[],
      summary: {
        totalSpend: 0,
        totalImpressions: 0,
        totalClicks: 0,
        totalConversions: 0,
        avgCTR: 0,
        avgCPC: 0,
        avgROAS: 0,
      },
    };

    // Get page metrics if pageId is provided
    if (pageId) {
      const pageMetrics = await prisma.pageMetric.findMany({
        where: {
          pageId,
          userId: session.user.id,
        },
        orderBy: { date: 'asc' },
      });
      metrics.pageMetrics = pageMetrics;
    }

    // Get ad metrics if adAccountId is provided
    if (adAccountId) {
      const adMetrics = await prisma.adMetric.findMany({
        where: {
          ad: {
            adSet: {
              campaign: {
                adAccountId,
                userId: session.user.id,
              },
            },
          },
        },
        include: {
          ad: {
            select: {
              name: true,
              adSet: {
                select: {
                  name: true,
                  campaign: {
                    select: {
                      name: true,
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: { date: 'asc' },
      });
      metrics.adMetrics = adMetrics;

      // Calculate summary
      if (adMetrics.length > 0) {
        const totalSpend = adMetrics.reduce((sum, m) => sum + (m.spend || 0), 0);
        const totalImpressions = adMetrics.reduce((sum, m) => sum + (m.impressions || 0), 0);
        const totalClicks = adMetrics.reduce((sum, m) => sum + (m.clicks || 0), 0);
        const totalConversions = adMetrics.reduce((sum, m) => sum + (m.conversions || 0), 0);
        const avgCTR = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
        const avgCPC = totalClicks > 0 ? totalSpend / totalClicks : 0;
        const avgROAS = totalSpend > 0 ? (adMetrics.reduce((sum, m) => sum + (m.conversionValue || 0), 0) / totalSpend) : 0;

        metrics.summary = {
          totalSpend,
          totalImpressions,
          totalClicks,
          totalConversions,
          avgCTR,
          avgCPC,
          avgROAS,
        };
      }
    }

    return NextResponse.json({ metrics });
  } catch (error) {
    console.error('Get metrics error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch metrics' },
      { status: 500 }
    );
  }
}