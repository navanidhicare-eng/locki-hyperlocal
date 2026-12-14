import { Types } from 'mongoose';
import { NextRequest, NextResponse } from 'next/server';
import { jsonError, requireSession } from '@/lib/apiResponse';
import { connectMongo } from '@/lib/mongodb';
import { WalletTransactionModel } from '@/lib/models/WalletTransaction';

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    await connectMongo();

    const rawPage = Number(req.nextUrl.searchParams.get('page') || 1);
    const rawLimit = Number(req.nextUrl.searchParams.get('limit') || 8);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const limit =
      Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(50, Math.floor(rawLimit)) : 8;

    const filter = { profileId: new Types.ObjectId(session.id) };

    const [total, transactions] = await Promise.all([
      WalletTransactionModel.countDocuments(filter),
      WalletTransactionModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));

    return NextResponse.json({
      success: true,
      transactions: transactions.map((t) => ({
        id: t._id.toString(),
        txType: t.type,
        direction: t.direction,
        amount: t.amount,
        balanceBefore: t.balanceBefore,
        balanceAfter: t.balanceAfter,
        levelDepth: t.levelDepth,
        note: t.note,
        createdAt: t.createdAt,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasPrev: page > 1,
        hasNext: page < totalPages,
      },
    });
  } catch (err) {
    return jsonError(err);
  }
}
