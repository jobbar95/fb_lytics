import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getFacebookService } from '@/lib/facebook';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const fbService = await getFacebookService(session.user.id);

    if (!fbService) {
      return NextResponse.json(
        { error: 'Facebook account not connected' },
        { status: 400 }
      );
    }

    // Sync pages and ad accounts
    const [pages, adAccounts] = await Promise.all([
      fbService.syncPages(),
      fbService.syncAdAccounts(),
    ]);

    return NextResponse.json({
      message: 'Data synced successfully',
      data: {
        pagesCount: pages.length,
        adAccountsCount: adAccounts.length,
      },
    });
  } catch (error) {
    console.error('Sync error:', error);
    return NextResponse.json(
      { error: 'Failed to sync data' },
      { status: 500 }
    );
  }
}