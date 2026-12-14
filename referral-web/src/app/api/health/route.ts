import { NextResponse } from 'next/server';
import { connectMongo } from '@/lib/mongodb';

export async function GET() {
  try {
    await connectMongo();
    return NextResponse.json({
      success: true,
      service: 'Loki Referral, Wallet & Business Activation Portal',
      database: 'mongodb-connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        service: 'Loki Referral, Wallet & Business Activation Portal',
        database: 'disconnected',
        error: err instanceof Error ? err.message : 'MongoDB connection failed',
      },
      { status: 503 }
    );
  }
}
