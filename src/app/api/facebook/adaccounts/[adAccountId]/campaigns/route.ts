import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getFacebookService } from '@/lib/facebook';

export async function GET(
  request: NextRequest,
  { params }: { params: { adAccountId: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { adAccountId } = params;

    // Verify the ad account belongs to the user
    const adAccount = await prisma.adAccount.findFirst({
      where: {
        id: adAccountId,
        userId: session.user.id,
      },
    });

    if (!adAccount) {
      return NextResponse.json(
        { error: 'Ad account not found' },
        { status: 404 }
      );
    }

    const campaigns = await prisma.campaign.findMany({
      where: { adAccountId },
      include: {
        adSets: {
          select: {
            id: true,
            name: true,
            status: true,
            _count: {
              select: {
                ads: true,
              },
            },
          },
        },
        _count: {
          select: {
            adSets: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ campaigns });
  } catch (error) {
    console.error('Get campaigns error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch campaigns' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { adAccountId: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { adAccountId } = params;

    // Verify the ad account belongs to the user
    const adAccount = await prisma.adAccount.findFirst({
      where: {
        id: adAccountId,
        userId: session.user.id,
      },
    });

    if (!adAccount) {
      return NextResponse.json(
        { error: 'Ad account not found' },
        { status: 404 }
      );
    }

    const fbService = await getFacebookService(session.user.id);

    if (!fbService) {
      return NextResponse.json(
        { error: 'Facebook account not connected' },
        { status: 400 }
      );
    }

    // Sync campaigns from Facebook
    const campaigns = await fbService.syncCampaigns(adAccountId);

    return NextResponse.json({
      message: 'Campaigns synced successfully',
      campaigns,
    });
  } catch (error) {
    console.error('Sync campaigns error:', error);
    return NextResponse.json(
      { error: 'Failed to sync campaigns' },
      { status: 500 }
    );
  }
}