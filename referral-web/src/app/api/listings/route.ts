import { Types } from 'mongoose';
import { NextRequest, NextResponse } from 'next/server';
import { jsonError, requireSession } from '@/lib/apiResponse';
import { connectMongo } from '@/lib/mongodb';
import { BusinessListingModel } from '@/lib/models/BusinessListing';
import { createUserBusinessListing } from '@/services/referralService';

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(req);
    await connectMongo();
    const listings = await BusinessListingModel.find({
      profileId: new Types.ObjectId(session.id),
    })
      .sort({ createdAt: -1 })
      .lean();
    return NextResponse.json({
      success: true,
      listings: listings.map((l) => ({
        id: l._id.toString(),
        businessName: l.businessName,
        businessType: l.businessType,
        categoryName: l.categoryName,
        subCategoryName: l.subCategoryName,
        mandal: l.mandal,
        address: l.address,
        phone: l.phone,
        status: l.status,
        isActive: l.isActive,
        isVisible: l.isVisible,
        lokiBusinessId: l.lokiBusinessId,
      })),
    });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession(req);
    const body = await req.json();
    const listing = await createUserBusinessListing(session.id, {
      businessName: body.businessName || '',
      businessType: body.businessType || 'service',
      categoryId: body.categoryId || 'cat_services',
      categoryName: body.categoryName || 'Services',
      subCategoryId: body.subCategoryId || '',
      subCategoryName: body.subCategoryName || '',
      phone: body.phone,
      district: body.district || 'Anakapalli',
      mandal: body.mandal || 'Chodavaram',
      village: body.village || '',
      address: body.address || '',
      timings: body.timings || '9:00 AM to 9:00 PM',
      description: body.description || '',
    });

    return NextResponse.json(
      {
        success: true,
        message:
          listing.status === 'ACTIVE'
            ? 'Business listed and published immediately to the Loki mobile app.'
            : 'Business saved. It will become visible in the Loki mobile app once your ₹1,000 activation code is redeemed.',
        listing: {
          id: listing._id.toString(),
          businessName: listing.businessName,
          status: listing.status,
          isActive: listing.isActive,
          isVisible: listing.isVisible,
          lokiBusinessId: listing.lokiBusinessId,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return jsonError(err);
  }
}
