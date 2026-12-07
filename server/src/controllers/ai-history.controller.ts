import { Types } from "mongoose";
import type { Request, Response } from "express";
import {
  getAIHistory,
  updateAIConversation,
  deleteAIConversation,
} from "../services/ai-history.service";
import { AppError } from "../utils/app-error";

export async function getAIHistoryController(req: Request, res: Response) {
  const conversations = await getAIHistory(req.userId);
  res.json({ success: true, data: conversations });
}

export async function updateAIHistoryController(req: Request, res: Response) {
  const rawConversationId = req.params.conversationId;
  const conversationId = Array.isArray(rawConversationId)
    ? rawConversationId[0]
    : rawConversationId;
  if (!Types.ObjectId.isValid(conversationId))
    throw new AppError("Invalid conversation ID", 400);

  const updates: { title?: string; isPinned?: boolean } = {};
  if (typeof req.body.title === "string") {
    const title = req.body.title.trim();
    if (!title || title.length > 100)
      throw new AppError("Title must be between 1 and 100 characters", 400);
    updates.title = title;
  }
  if (typeof req.body.isPinned === "boolean")
    updates.isPinned = req.body.isPinned;
  if (!Object.keys(updates).length)
    throw new AppError("No valid updates provided", 400);

  const conversation = await updateAIConversation(
    req.userId,
    conversationId,
    updates,
  );
  if (!conversation) throw new AppError("Conversation not found", 404);
  res.json({ success: true, data: conversation });
}

export async function deleteAIHistoryController(req: Request, res: Response) {
  const rawConversationId = req.params.conversationId;
  const conversationId = Array.isArray(rawConversationId)
    ? rawConversationId[0]
    : rawConversationId;
  if (!Types.ObjectId.isValid(conversationId))
    throw new AppError("Invalid conversation ID", 400);
  const conversation = await deleteAIConversation(req.userId, conversationId);
  if (!conversation) throw new AppError("Conversation not found", 404);
  res.json({ success: true, message: "Conversation deleted successfully" });
}
