import { Types } from "mongoose";
import AIConversation from "../models/AIConversation";

export async function getAIHistory(userId: string) {
  const conversations = await AIConversation.find({
    userId: new Types.ObjectId(userId),
  })
    .sort({ isPinned: -1, pinOrder: 1, pinnedAt: 1, updatedAt: -1 })
    .limit(50)
    .select("_id title isPinned pinnedAt pinOrder messages createdAt updatedAt")
    .lean();

  return conversations.map((conversation) => ({
    _id: conversation._id.toString(),
    title: conversation.title,
    isPinned: conversation.isPinned,
    pinnedAt: conversation.pinnedAt,
    pinOrder: conversation.pinOrder,
    messages: conversation.messages,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
  }));
}

export async function updateAIConversation(
  userId: string,
  conversationId: string,
  updates: { title?: string; isPinned?: boolean },
) {
  const userObjectId = new Types.ObjectId(userId);
  const filter = { _id: conversationId, userId: userObjectId };
  const conversation = await AIConversation.findOne(filter);

  if (!conversation) return null;

  const updateData: {
    title?: string;
    isPinned?: boolean;
    pinnedAt?: Date | null;
    pinOrder?: number | null;
  } = {};

  if (updates.title !== undefined) {
    updateData.title = updates.title;
  }

  if (updates.isPinned === true && !conversation.isPinned) {
    // Migrate existing pinned chats that predate pinOrder, preserving their
    // previous pinnedAt order, then append this chat at the end.
    const existingPinned = await AIConversation.find({
      userId: userObjectId,
      isPinned: true,
      _id: { $ne: conversation._id },
    }).sort({ pinOrder: 1, pinnedAt: 1, createdAt: 1, _id: 1 });

    let maxOrder = 0;

    if (existingPinned.some((item) => item.pinOrder == null)) {
      // One-time migration: normalize all existing pinned chats to sequential
      // positions while preserving their current pinOrder/pinnedAt order.
      const migrationOps = existingPinned.map((item, index) => ({
        updateOne: {
          filter: { _id: item._id, userId: userObjectId },
          update: { $set: { pinOrder: index + 1 } },
        },
      }));

      if (migrationOps.length) {
        await AIConversation.bulkWrite(migrationOps);
      }
      maxOrder = existingPinned.length;
    } else {
      maxOrder = existingPinned.reduce(
        (max, item) => Math.max(max, item.pinOrder ?? 0),
        0,
      );
    }

    updateData.isPinned = true;
    updateData.pinnedAt = new Date();
    updateData.pinOrder = maxOrder + 1;
  }

  if (updates.isPinned === false && conversation.isPinned) {
    updateData.isPinned = false;
    updateData.pinnedAt = null;
    updateData.pinOrder = null;
  }
  return AIConversation.findOneAndUpdate(
    filter,
    { $set: updateData },
    { new: true, runValidators: true },
  ).select("_id title isPinned pinnedAt pinOrder messages createdAt updatedAt");
}

export async function deleteAIConversation(
  userId: string,
  conversationId: string,
) {
  return AIConversation.findOneAndDelete({
    _id: conversationId,
    userId: new Types.ObjectId(userId),
  });
}
