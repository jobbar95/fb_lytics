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

    const adAccounts = await prisma.adAccount.findMany({
      where: { userId: session.user.id },
      include: {
        campaigns: {
          select: {
            id: true,
            name: true,
            status: true,
            _count: {
              select: {
                adSets: true,
              },
            },
          },
        },
        _count: {
          select: {
            campaigns: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ adAccounts });
  } catch (error) {
    console.error('Get ad accounts error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch ad accounts' },
      { status: 500 }
    );
  }
}