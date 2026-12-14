import { Types } from 'mongoose';
import { NextRequest, NextResponse } from 'next/server';
import { jsonError, requireAdminSession } from '@/lib/apiResponse';
import { connectMongo } from '@/lib/mongodb';
import { MonthlyBonusPlanModel } from '@/lib/models/MonthlyBonusPlan';
import { ReferralProfileModel } from '@/lib/models/ReferralProfile';
import { WalletTransactionModel } from '@/lib/models/WalletTransaction';

export async function GET(req: NextRequest) {
  try {
    await requireAdminSession(req);
    await connectMongo();
    const userId = req.nextUrl.searchParams.get('userId') || '';
    const focusIdParam = req.nextUrl.searchParams.get('focusId') || '';

    if (!Types.ObjectId.isValid(userId)) {
      return NextResponse.json({ success: false, message: 'Valid profile ID required' }, { status: 400 });
    }
    const rootId = new Types.ObjectId(userId);
    const rootProfile = await ReferralProfileModel.findById(rootId)
      .select('fullName phone email permanentId referralCode ancestors status walletBalance activatedAt')
      .lean();

    if (!rootProfile) {
      return NextResponse.json({ success: false, message: 'Profile not found' }, { status: 404 });
    }

    let focusProfile = rootProfile;
    if (focusIdParam && focusIdParam !== rootId.toString()) {
      if (!Types.ObjectId.isValid(focusIdParam)) {
        return NextResponse.json({ success: false, message: 'Valid focus ID required' }, { status: 400 });
      }
      const candidate = await ReferralProfileModel.findById(new Types.ObjectId(focusIdParam))
        .select('fullName phone email permanentId referralCode ancestors status walletBalance activatedAt')
        .lean();
      if (!candidate) {
        return NextResponse.json({ success: false, message: 'Focused partner not found' }, { status: 404 });
      }
      focusProfile = candidate;
    }

    const focusId = focusProfile._id;
    const focusAncestors = focusProfile.ancestors || [];
    const rootIdx = focusAncestors.findIndex((aid) => aid.equals(rootId));
    const trailIds = focusId.equals(rootId)
      ? [rootId]
      : [...(rootIdx >= 0 ? focusAncestors.slice(rootIdx) : [rootId]), focusId];

    const [trailDocs, directChildren, totalDownlinesCount, transactions, milestones] =
      await Promise.all([
        ReferralProfileModel.find({ _id: { $in: trailIds } })
          .select('fullName permanentId referralCode status walletBalance')
          .lean(),
        ReferralProfileModel.find({ sponsorId: focusId })
          .select('fullName phone permanentId referralCode status walletBalance createdAt')
          .sort({ createdAt: -1 })
          .limit(200)
          .lean(),
        ReferralProfileModel.countDocuments({ ancestors: rootId }),
        WalletTransactionModel.find({ profileId: focusId }).sort({ createdAt: -1 }).limit(30).lean(),
        MonthlyBonusPlanModel.find({ profileId: focusId }).sort({ levelReached: 1 }).lean(),
      ]);

    const childIds = directChildren.map((c) => c._id);
    const childCountsAgg = childIds.length
      ? await ReferralProfileModel.aggregate<{ _id: Types.ObjectId; count: number }>([
          { $match: { sponsorId: { $in: childIds } } },
          { $group: { _id: '$sponsorId', count: { $sum: 1 } } },
        ])
      : [];
    const childCountMap = new Map(childCountsAgg.map((row) => [row._id.toString(), row.count]));

    const trailMap = new Map(trailDocs.map((d) => [d._id.toString(), d]));
    const breadcrumb = trailIds
      .map((oid) => trailMap.get(oid.toString()))
      .filter((d): d is NonNullable<typeof d> => Boolean(d))
      .map((d) => ({
        id: d._id.toString(),
        name: d.fullName,
        permanentId: d.permanentId,
        referralCode: d.referralCode,
        accountStatus: d.status,
      }));

    return NextResponse.json({
      success: true,
      user: {
        id: rootProfile._id.toString(),
        name: rootProfile.fullName,
        permanentId: rootProfile.permanentId,
        referralCode: rootProfile.referralCode,
        walletBalance: rootProfile.walletBalance,
        accountStatus: rootProfile.status,
      },
      focus: {
        id: focusProfile._id.toString(),
        name: focusProfile.fullName,
        permanentId: focusProfile.permanentId,
        referralCode: focusProfile.referralCode,
        walletBalance: focusProfile.walletBalance,
        accountStatus: focusProfile.status,
      },
      breadcrumb,
      children: directChildren.map((c) => ({
        id: c._id.toString(),
        name: c.fullName,
        phone: c.phone,
        permanentId: c.permanentId,
        referralCode: c.referralCode,
        accountStatus: c.status,
        walletBalance: c.walletBalance,
        directCount: childCountMap.get(c._id.toString()) ?? 0,
      })),
      totalDownlinesCount,
      transactions: transactions.map((t) => ({
        id: t._id.toString(),
        txType: t.type,
        direction: t.direction,
        amount: t.amount,
        note: t.note,
        createdAt: t.createdAt,
      })),
      milestones,
    });
  } catch (err) {
    return jsonError(err);
  }
}
