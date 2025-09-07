import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getFacebookService } from '@/lib/facebook';

export async function GET(
  request: NextRequest,
  { params }: { params: { campaignId: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { campaignId } = params;

    // Verify the campaign belongs to the user
    const campaign = await prisma.campaign.findFirst({
      where: {
        id: campaignId,
        userId: session.user.id,
      },
    });

    if (!campaign) {
      return NextResponse.json(
        { error: 'Campaign not found' },
        { status: 404 }
      );
    }

    const adSets = await prisma.adSet.findMany({
      where: { campaignId },
      include: {
        ads: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
        _count: {
          select: {
            ads: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ adSets });
  } catch (error) {
    console.error('Get ad sets error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch ad sets' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { campaignId: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { campaignId } = params;

    // Verify the campaign belongs to the user
    const campaign = await prisma.campaign.findFirst({
      where: {
        id: campaignId,
        userId: session.user.id,
      },
    });

    if (!campaign) {
      return NextResponse.json(
        { error: 'Campaign not found' },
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

    // Sync ad sets from Facebook
    const adSets = await fbService.syncAdSets(campaignId);

    return NextResponse.json({
      message: 'Ad sets synced successfully',
      adSets,
    });
  } catch (error) {
    console.error('Sync ad sets error:', error);
    return NextResponse.json(
      { error: 'Failed to sync ad sets' },
      { status: 500 }
    );
  }
}