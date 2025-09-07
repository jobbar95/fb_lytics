import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getFacebookService } from '@/lib/facebook';

export async function GET(
  request: NextRequest,
  { params }: { params: { adSetId: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { adSetId } = params;

    // Verify the ad set belongs to the user
    const adSet = await prisma.adSet.findFirst({
      where: {
        id: adSetId,
        userId: session.user.id,
      },
    });

    if (!adSet) {
      return NextResponse.json(
        { error: 'Ad set not found' },
        { status: 404 }
      );
    }

    const ads = await prisma.ad.findMany({
      where: { adSetId },
      include: {
        metrics: {
          orderBy: { date: 'desc' },
          take: 1, // Get latest metrics
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ ads });
  } catch (error) {
    console.error('Get ads error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch ads' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { adSetId: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { adSetId } = params;

    // Verify the ad set belongs to the user
    const adSet = await prisma.adSet.findFirst({
      where: {
        id: adSetId,
        userId: session.user.id,
      },
    });

    if (!adSet) {
      return NextResponse.json(
        { error: 'Ad set not found' },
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

    // Sync ads from Facebook
    const ads = await fbService.syncAds(adSetId);

    return NextResponse.json({
      message: 'Ads synced successfully',
      ads,
    });
  } catch (error) {
    console.error('Sync ads error:', error);
    return NextResponse.json(
      { error: 'Failed to sync ads' },
      { status: 500 }
    );
  }
}