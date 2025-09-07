import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { FacebookService } from '@/lib/facebook';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { accessToken } = await request.json();

    if (!accessToken) {
      return NextResponse.json(
        { error: 'Access token is required' },
        { status: 400 }
      );
    }

    // Exchange short-lived token for long-lived token
    const longLivedToken = await FacebookService.exchangeToken(accessToken);

    // Store the connection in database
    const connection = await prisma.facebookConnection.upsert({
      where: {
        userId_facebookUserId: {
          userId: session.user.id,
          facebookUserId: 'temp', // We'll update this after getting user info
        },
      },
      update: {
        accessToken: longLivedToken, // This should be encrypted in production
        updatedAt: new Date(),
      },
      create: {
        userId: session.user.id,
        accessToken: longLivedToken, // This should be encrypted in production
        facebookUserId: 'temp', // We'll update this after getting user info
        facebookUserName: 'Unknown',
      },
    });

    // Get Facebook user info
    const fbService = new FacebookService(longLivedToken, session.user.id);
    const userInfo = await fbService.getPages(); // This will give us user info

    // Update connection with proper user ID
    await prisma.facebookConnection.update({
      where: { id: connection.id },
      data: {
        facebookUserId: 'me', // Facebook user ID
        facebookUserName: 'Facebook User',
      },
    });

    return NextResponse.json({
      message: 'Facebook account connected successfully',
      connection: {
        id: connection.id,
        facebookUserId: connection.facebookUserId,
        facebookUserName: connection.facebookUserName,
      },
    });
  } catch (error) {
    console.error('Facebook connect error:', error);
    return NextResponse.json(
      { error: 'Failed to connect Facebook account' },
      { status: 500 }
    );
  }
}