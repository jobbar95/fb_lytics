import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getFacebookService } from '@/lib/facebook';

export async function GET(
  request: NextRequest,
  { params }: { params: { pageId: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { pageId } = params;

    // Verify the page belongs to the user
    const page = await prisma.page.findFirst({
      where: {
        id: pageId,
        userId: session.user.id,
      },
    });

    if (!page) {
      return NextResponse.json(
        { error: 'Page not found' },
        { status: 404 }
      );
    }

    // Get posts from database
    const posts = await prisma.post.findMany({
      where: { pageId },
      orderBy: { createdTime: 'desc' },
      take: 50, // Limit to 50 most recent posts
    });

    return NextResponse.json({ posts });
  } catch (error) {
    console.error('Get posts error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch posts' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { pageId: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { pageId } = params;

    // Verify the page belongs to the user
    const page = await prisma.page.findFirst({
      where: {
        id: pageId,
        userId: session.user.id,
      },
    });

    if (!page) {
      return NextResponse.json(
        { error: 'Page not found' },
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

    // Fetch posts from Facebook API
    const fbPosts = await fbService.getPagePosts(page.facebookPageId, 50);

    // Store posts in database
    const posts = [];
    for (const fbPost of fbPosts) {
      const post = await prisma.post.upsert({
        where: {
          userId_facebookPostId: {
            userId: session.user.id,
            facebookPostId: fbPost.id,
          },
        },
        update: {
          message: fbPost.message,
        },
        create: {
          userId: session.user.id,
          pageId,
          facebookPostId: fbPost.id,
          message: fbPost.message,
          createdTime: new Date(fbPost.created_time),
        },
      });
      posts.push(post);
    }

    return NextResponse.json({
      message: 'Posts synced successfully',
      posts,
    });
  } catch (error) {
    console.error('Sync posts error:', error);
    return NextResponse.json(
      { error: 'Failed to sync posts' },
      { status: 500 }
    );
  }
}