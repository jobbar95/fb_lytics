import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { addSyncJob } from '@/lib/queue';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { type, adAccountId, campaignId, adSetId, pageId } = await request.json();

    if (!type) {
      return NextResponse.json(
        { error: 'Sync type is required' },
        { status: 400 }
      );
    }

    const jobId = await addSyncJob({
      userId: session.user.id,
      type,
      adAccountId,
      campaignId,
      adSetId,
      pageId,
    });

    return NextResponse.json({
      message: 'Sync job queued successfully',
      jobId,
    });
  } catch (error) {
    console.error('Trigger sync error:', error);
    return NextResponse.json(
      { error: 'Failed to trigger sync' },
      { status: 500 }
    );
  }
}