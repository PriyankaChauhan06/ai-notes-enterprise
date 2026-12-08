import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  askAI,
  generateAI,
  getAIHistory,
  updateAIHistory,
  deleteAIHistory,
} from "../services/ai.service";
import { useNotesContext } from "../contexts/NotesContext";
import { getApiErrorMessage } from "../utils/api-error";
import { Pencil, Pin, PinOff, Trash2 } from "lucide-react";
import type {
  AIConversation,
  AINote,
  AISource,
  AskAIResult,
} from "../types/ai-assistant.props";
import {
  Button,
  Card,
  Textarea,
  Input,
  Dialog,
} from "../components/common/index";
import { getStoredUser } from "../utils/auth-storage";

type AIMode = "ask" | "generate";
type PendingAction = NonNullable<AskAIResult["pendingAction"]>;

function AIAssistant() {
  const [prompt, setPrompt] = useState("");
  const [response, setResponse] = useState("");
  const [mode, setMode] = useState<AIMode>("generate");
  const [generatedPrompt, setGeneratedPrompt] = useState("");
  const [editingHistoryTitle, setEditingHistoryTitle] = useState("");
  const [, setSources] = useState<AISource[]>([]);
  const [history, setHistory] = useState<AIConversation[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [generatedNoteErrors, setGeneratedNoteErrors] = useState({
    title: false,
    category: false,
    tags: false,
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [isDeleteHistoryDialogOpen, setIsDeleteHistoryDialogOpen] =
    useState(false);
  const [generatedNote, setGeneratedNote] = useState<AINote | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [openHistoryMenu, setOpenHistoryMenu] = useState<string | null>(null);
  const [editingHistoryId, setEditingHistoryId] = useState<string | null>(null);
  const [conversationToDelete, setConversationToDelete] =
    useState<AIConversation | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null,
  );

  const noteEndRef = useRef<HTMLDivElement | null>(null);

  const { addNote, addNoteToState, updateNoteInState, removeNoteFromState } =
    useNotesContext();

  const { name }: any = getStoredUser() || { name: "User" };

  useEffect(() => {
    async function loadHistory() {
      setIsHistoryLoading(true);
      try {
        const result = await getAIHistory();

        const sortedHistory = [...result].sort(
          (a, b) =>
            Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)) ||
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        );
        setHistory(sortedHistory);
      } catch (error) {
        console.error("Failed to load AI history:", error);
        toast.error("Failed to load AI history.");
      } finally {
        setIsHistoryLoading(false);
      }
    }

    loadHistory();
  }, []);

  function getConversation(conversationId: string | null) {
    if (!conversationId) return null;

    return (
      history.find((conversation) => conversation._id === conversationId) ??
      null
    );
  }

  function getConversationTitle(conversation: AIConversation) {
    if (conversation.title?.trim()) return conversation.title.trim();

    const firstUserMessage = conversation.messages.find(
      (message) => message.role === "user",
    );
    if (!firstUserMessage) return "New Chat";

    const title = firstUserMessage.content.trim();
    return title.length > 45 ? `${title.slice(0, 45)}...` : title;
  }

  function handleEditHistoryTitle(conversation: AIConversation) {
    setEditingHistoryId(conversation._id);
    setEditingHistoryTitle(getConversationTitle(conversation));
    setOpenHistoryMenu(null);
  }

  async function handleSaveHistoryTitle(conversation: AIConversation) {
    const nextTitle = editingHistoryTitle.trim();
    const currentTitle = getConversationTitle(conversation);

    if (!nextTitle) {
      toast.error("Chat title cannot be empty.");
      return;
    }

    if (nextTitle === currentTitle) {
      setEditingHistoryId(null);
      setEditingHistoryTitle("");
      return;
    }

    try {
      const updated = await updateAIHistory(conversation._id, {
        title: nextTitle,
      });
      setHistory((items) =>
        items.map((item) =>
          item._id === conversation._id
            ? { ...item, title: updated.title ?? nextTitle }
            : item,
        ),
      );
      setEditingHistoryId(null);
      setEditingHistoryTitle("");
      toast.success("Chat title updated.");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleToggleHistoryPin(conversation: AIConversation) {
    const isPinned = !conversation.isPinned;
    try {
      await updateAIHistory(conversation._id, { isPinned });
      setHistory((items) =>
        [
          ...items.map((item) =>
            item._id === conversation._id ? { ...item, isPinned } : item,
          ),
        ].sort(
          (a, b) =>
            Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)) ||
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        ),
      );
      toast.success(isPinned ? "Chat pinned to top." : "Chat unpinned.");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setOpenHistoryMenu(null);
    }
  }

  const handleOpenDeleteHistoryDialog = (conversation: AIConversation) => {
    setConversationToDelete(conversation);
    setIsDeleteHistoryDialogOpen(true);
  };

  const handleCloseDeleteHistoryDialog = () => {
    setIsDeleteHistoryDialogOpen(false);
    setConversationToDelete(null);
  };

  async function handleConfirmDeleteHistory() {
    if (!conversationToDelete) return;

    try {
      await deleteAIHistory(conversationToDelete._id);

      setHistory((items) =>
        items.filter((item) => item._id !== conversationToDelete._id),
      );

      if (conversationId === conversationToDelete._id) {
        setConversationId(null);
        setResponse("");
        setSources([]);
        setPendingAction(null);
        setPrompt("");
      }

      toast.success("Chat history deleted permanently.");
      handleCloseDeleteHistoryDialog();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setOpenHistoryMenu(null);
    }
  }

  async function handleGenerate() {
    if (!prompt.trim() || isGenerating) return;

    const currentPrompt = prompt.trim();

    if (mode === "generate") {
      setGeneratedPrompt(currentPrompt);
    }

    setResponse("");
    setGeneratedNote(null);
    setIsGenerating(true);

    try {
      if (mode === "ask") {
        const result = await askAI({
          question: currentPrompt,
          conversationId,
        });

        // If AI created a note, immediately add it to NotesContext
        if (result.createdNote) {
          addNoteToState(result.createdNote);
        }

        if (result.deletedNote) {
          removeNoteFromState(result.deletedNote.id);
        }

        if (result.updatedNote) {
          updateNoteInState(result.updatedNote);
        }

        if (result.conversationDeleted) {
          setHistory((currentHistory) =>
            currentHistory.filter(
              (conversation) => conversation._id !== result.conversationId,
            ),
          );

          setConversationId(null);
        } else {
          applyAgentResult(result);
        }

        // applyAgentResult(result);

        // Update history immediately without refreshing
        updateConversationHistory(
          result.conversationId,
          currentPrompt,
          result.answer,
        );
      } else {
        setConversationId(null);
        setResponse("");
        setGeneratedNote(null);
        setPendingAction(null);

        const result = await generateAI(currentPrompt);
        setResponse(result.response);
        setGeneratedNote(result.note);
      }
      setPrompt("");
    } catch (error) {
      console.error("AI generation error:", getApiErrorMessage(error));
      toast.error(getApiErrorMessage(error));
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleSaveNote() {
    if (!generatedNote || isSaving) return;

    const newErrors = {
      title: !generatedNote.title.trim(),
      category: !generatedNote.category.trim(),
      tags: !generatedNote.tags.some((tag) => tag.trim()),
    };

    setGeneratedNoteErrors(newErrors);

    const emptyFields = Object.entries(newErrors)
      .filter(([_, isEmpty]) => isEmpty)
      .map(([field]) => field);

    if (emptyFields.length > 0) {
      toast.error(`Please fill ${emptyFields.join(", ")} fields`);
      return;
    }

    setIsSaving(true);

    try {
      await addNote({
        title: generatedNote.title.trim(),
        description: generatedNote.description.trim(),
        category: generatedNote.category.trim(),
        tags: generatedNote.tags,
        source: "ai",
      });

      setGeneratedNote(null);
      setGeneratedNoteErrors({ title: false, category: false, tags: false });
      setResponse("");
      setPrompt("");
    } catch (error) {
      console.error("Failed to save note:", getApiErrorMessage(error));
      toast.error(getApiErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleRegenerate() {
    if (!generatedPrompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setResponse("");
    setGeneratedNote(null);

    try {
      const result = await generateAI(generatedPrompt);

      setResponse(result.response);
      setGeneratedNote(result.note);
    } catch (error) {
      console.error("AI regeneration error:", getApiErrorMessage(error));
      toast.error(getApiErrorMessage(error));
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleCopy() {
    if (!response) return;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(response);
      } else {
        const textArea = document.createElement("textarea");

        textArea.value = response;
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        textArea.style.top = "0";

        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();

        const copied = document.execCommand("copy");
        document.body.removeChild(textArea);

        if (!copied) {
          throw new Error("Fallback copy failed");
        }
      }

      toast.success("Response copied successfully!");
    } catch (error) {
      console.error("Clipboard copy failed:", error);
      toast.error("Unable to copy response.");
    }
  }

  async function handleConfirmAction() {
    if (!conversationId || !pendingAction) return;

    setIsGenerating(true);

    try {
      const result = await askAI({ question: "Yes", conversationId });

      if (result.updatedNote) {
        updateNoteInState(result.updatedNote);
      }

      if (result.deletedNote) {
        removeNoteFromState(result.deletedNote.id);
      }

      // applyAgentResult(result);

      if (result.conversationDeleted) {
        setHistory((currentHistory) =>
          currentHistory.filter(
            (conversation) => conversation._id !== result.conversationId,
          ),
        );

        setConversationId(null);
        setPendingAction(null);
        setResponse("");
        setPrompt("");
      } else {
        applyAgentResult(result);

        updateConversationHistory(
          result.conversationId,
          undefined,
          result.answer,
        );
      }
    } catch (error) {
      console.error("AI action error:", getApiErrorMessage(error));
      toast.error(getApiErrorMessage(error));
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleCancelAction() {
    if (!conversationId || !pendingAction) return;

    setIsGenerating(true);

    try {
      const result = await askAI({ question: "No", conversationId });

      applyAgentResult(result);

      updateConversationHistory(
        result.conversationId,
        undefined,
        result.answer,
      );
    } catch (error) {
      console.error("AI action error:", getApiErrorMessage(error));
      toast.error(getApiErrorMessage(error));
    } finally {
      setIsGenerating(false);
    }
  }

  function handleModeChange(nextMode: AIMode) {
    if (nextMode === mode) return;

    setMode(nextMode);

    // Reset current chat
    setConversationId(null);

    // Reset prompt and generated content
    setPrompt("");
    setResponse("");
    setGeneratedNote(null);
    setPendingAction(null);
  }

  function handleNewChat() {
    setConversationId(null);
    setPrompt("");
    setResponse("");
    setGeneratedNote(null);
    setPendingAction(null);
  }

  function updateConversationHistory(
    conversationId: string,
    userMessage?: string,
    assistantMessage?: string,
  ) {
    setHistory((currentHistory) => {
      const existingConversation = currentHistory.find(
        (conversation) => conversation._id === conversationId,
      );

      if (existingConversation) {
        const updatedConversation: AIConversation = {
          ...existingConversation,
          messages: [
            ...existingConversation.messages,
            ...(userMessage
              ? [
                  {
                    role: "user" as const,
                    content: userMessage,
                  },
                ]
              : []),
            ...(assistantMessage
              ? [
                  {
                    role: "assistant" as const,
                    content: assistantMessage,
                  },
                ]
              : []),
          ],
          updatedAt: new Date().toISOString(),
        };

        return [
          updatedConversation,
          ...currentHistory.filter(
            (conversation) => conversation._id !== conversationId,
          ),
        ];
      }

      const now = new Date().toISOString();

      const newConversation: AIConversation = {
        _id: conversationId,
        messages: [
          ...(userMessage
            ? [
                {
                  role: "user" as const,
                  content: userMessage,
                },
              ]
            : []),
          ...(assistantMessage
            ? [
                {
                  role: "assistant" as const,
                  content: assistantMessage,
                },
              ]
            : []),
        ],
        createdAt: now,
        updatedAt: now,
      };

      return [newConversation, ...currentHistory];
    });
  }

  function applyAgentResult(result: AskAIResult) {
    setResponse(result.answer);
    setPendingAction(result?.pendingAction ?? null);
    if (result.conversationId) {
      setConversationId(result.conversationId);
    }
  }

  const selectedConversation = getConversation(conversationId);

  useEffect(() => {
    if (mode !== "ask" || !selectedConversation) return;

    noteEndRef.current?.scrollIntoView({ behavior: "instant", block: "end" });
  }, [conversationId, selectedConversation?.messages.length, mode]);

  return (
    <div className="flex flex-col h-full min-h-0 relative main-content">
      {/* Scrollable Result Area */}
      <div className="block md:flex items-start scrollbar-none overflow-y-auto md:h-full mb-3 md:mb-27 pr-1">
        {/* All Chats */}
        {mode === "ask" && (
          <Card className="flex flex-col h-80 md:h-full min-h-0 w-full md:w-52 scrollbar-none p-3 mb-3 md:mb-0 mr-3">
            <Button
              type="button"
              variant="secondary"
              onClick={handleNewChat}
              disabled={isGenerating}
              className="mb-3"
            >
              New
            </Button>

            {isHistoryLoading ? (
              <p className="text-sm text-center text-gray-500">
                Loading history...
              </p>
            ) : history.length === 0 ? (
              <p className="text-sm text-center text-gray-500">No notes yet.</p>
            ) : (
              <div className="space-y-3 scrollbar-none overflow-auto w-[-webkit-fill-available]">
                {history?.map((conversation) => {
                  const conversationTitle = getConversationTitle(conversation);
                  return (
                    <div
                      key={conversation._id}
                      className={`relative rounded-lg border p-0 transition ${
                        conversation._id === conversationId
                          ? "border-blue-300 bg-blue-50"
                          : "border-gray-200 bg-gray-50 hover:bg-gray-100"
                      }`}
                    >
                      <Button
                        type="button"
                        onClick={() => {
                          setMode("ask");
                          setConversationId(conversation._id);
                          setPrompt("");
                          setResponse("");
                          setSources([]);
                          setGeneratedNote(null);
                          setPendingAction(null);
                        }}
                        variant="transparent"
                        className="w-full text-left p-3"
                      >
                        <p
                          className={`truncate font-medium text-gray-800 ${
                            editingHistoryId === conversation._id
                              ? "invisible"
                              : ""
                          }`}
                          title={conversationTitle}
                        >
                          {conversationTitle}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {new Date(conversation.updatedAt).toLocaleString()}
                        </p>
                      </Button>

                      {editingHistoryId === conversation._id && (
                        <input
                          type="text"
                          value={editingHistoryTitle}
                          autoFocus
                          aria-label="Edit chat title"
                          className="absolute left-2 right-2 top-2 z-20 w-[calc(100%-1rem)] rounded-md border border-blue-400 bg-white px-2 py-1 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-blue-200"
                          onChange={(event) =>
                            setEditingHistoryTitle(event.target.value)
                          }
                          onFocus={(event) => event.currentTarget.select()}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              void handleSaveHistoryTitle(conversation);
                            }
                            if (event.key === "Escape") {
                              setEditingHistoryId(null);
                              setEditingHistoryTitle("");
                            }
                          }}
                        />
                      )}

                      {conversation.isPinned && (
                        <span
                          className="absolute right-8 top-2 text-xs"
                          title="Pinned"
                        >
                          📌
                        </span>
                      )}

                      <Button
                        type="button"
                        aria-label="Chat options"
                        title="Chat options"
                        onClick={() =>
                          setOpenHistoryMenu((current) =>
                            current === conversation._id
                              ? null
                              : conversation._id,
                          )
                        }
                        variant="transWhite"
                        className="absolute text-2xl right-1 top-1 rounded p-1"
                      >
                        ⋮
                      </Button>

                      {openHistoryMenu === conversation._id && (
                        <div className="absolute right-1 top-8 z-30 min-w-36 rounded-md border border-gray-200 bg-white p-1 shadow-lg">
                          {/* Edit */}
                          <Button
                            type="button"
                            onClick={() => handleEditHistoryTitle(conversation)}
                            variant="transWhite"
                            className="flex w-full items-center gap-2 rounded px-3 py-2 text-left hover:text-gray-500"
                          >
                            <Pencil size={15} />
                            <span>Rename</span>
                          </Button>

                          {/* Pin / Unpin */}
                          <Button
                            type="button"
                            onClick={() => handleToggleHistoryPin(conversation)}
                            variant="transWhite"
                            className="flex w-full items-center gap-2 rounded px-3 py-2 text-left hover:text-gray-500"
                          >
                            {conversation.isPinned ? (
                              <PinOff size={15} />
                            ) : (
                              <Pin size={15} />
                            )}

                            <span>
                              {conversation.isPinned ? "Unpin" : "Pin"}
                            </span>
                          </Button>

                          {/* Delete */}
                          <Button
                            type="button"
                            onClick={() => {
                              handleOpenDeleteHistoryDialog(conversation);
                              setOpenHistoryMenu(null);
                            }}
                            variant="transWhite"
                            className="flex w-full items-center gap-2 rounded px-3 py-2 text-left hover:text-gray-500"
                          >
                            <Trash2 size={15} />
                            <span>Delete</span>
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        )}

        <div className="flex flex-col gap-3 md:flex-row w-full h-full min-h-0">
          {/* AI Response */}
          {(response || selectedConversation?.messages?.length) && (
            <Card className="flex flex-col flex-1 h-full md:min-h-0 min-w-0">
              {/* Fixed Header */}
              <div className="mb-5 shrink-0">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-semibold text-gray-900">
                        AI Response
                      </h2>

                      {mode === "ask" && (
                        <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
                          Based on your notes
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-sm text-gray-500">
                      {mode === "ask"
                        ? "Generated using your notes as context."
                        : "Generated by the AI assistant."}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleCopy}
                    className="shrink-0"
                  >
                    Copy
                  </Button>
                </div>
              </div>

              {mode === "ask" && selectedConversation && (
                <div className="min-h-0 flex-1 space-y-4 scrollbar-none overflow-y-auto pr-1">
                  {selectedConversation.messages.map((message, index) => (
                    <div
                      key={`${selectedConversation._id}-${index}`}
                      className={`rounded-lg p-4 ${
                        message.role === "user" ? "bg-blue-50" : "bg-gray-50"
                      }`}
                    >
                      <p className="mb-1 text-xs font-semibold uppercase text-gray-500">
                        {message.role === "user" ? "You" : "AI"}
                      </p>

                      <p className="whitespace-pre-wrap text-sm leading-7 text-gray-700">
                        {message.content}
                      </p>
                    </div>
                  ))}

                  {/* Auto-scroll target */}
                  <div ref={noteEndRef} />
                </div>
              )}

              {/* Only Response Scrolls */}
              {mode === "generate" && response && (
                <div className="min-h-0 flex-1 scrollbar-none overflow-y-auto pr-1">
                  <div className="whitespace-pre-wrap rounded-lg bg-gray-50 p-5 text-sm leading-7 text-gray-700">
                    {response}
                  </div>
                </div>
              )}
            </Card>
          )}

          {/* Sources — only for RAG */}

          {/* Generated Note — only for Generate mode */}
          {mode === "generate" && generatedNote && (
            <Card className="flex flex-col flex-1 h-full min-h-0 min-w-0">
              {/* Fixed Header + Actions */}
              <div className="mb-5 shrink-0">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <h2 className="text-xl font-semibold text-gray-900">
                    Generated Note
                  </h2>

                  <div className="flex shrink-0 flex-wrap gap-3">
                    <Button
                      type="button"
                      onClick={handleSaveNote}
                      variant="blurBlue"
                      disabled={isSaving}
                    >
                      {isSaving ? "Saving..." : "Save Note"}
                    </Button>

                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleRegenerate}
                      disabled={
                        isGenerating || isSaving || !generatedPrompt.trim()
                      }
                    >
                      Regenerate
                    </Button>

                    <Button
                      type="button"
                      variant="blurBlue"
                      onClick={handleNewChat}
                      disabled={isGenerating}
                    >
                      New Chat
                    </Button>
                  </div>
                </div>
              </div>

              {/* Only Note Content Scrolls */}
              <div className="min-h-0 flex-1 scrollbar-none overflow-y-auto pr-1">
                <div className="space-y-5">
                  {/* Title */}
                  <Input
                    label="Title"
                    value={generatedNote.title}
                    disabled={isSaving}
                    className={
                      generatedNoteErrors.title
                        ? "border-red-500 focus:border-red-500"
                        : ""
                    }
                    onChange={(e) => {
                      setGeneratedNote({
                        ...generatedNote,
                        title: e.target.value,
                      });
                      setGeneratedNoteErrors((prev) => ({
                        ...prev,
                        title: false,
                      }));
                    }}
                  />

                  {/* Description */}
                  <Textarea
                    label="Description"
                    rows={8}
                    value={generatedNote.description}
                    disabled={isSaving}
                    onChange={(e) =>
                      setGeneratedNote({
                        ...generatedNote,
                        description: e.target.value,
                      })
                    }
                  />

                  {/* Category */}
                  <Input
                    label="Category"
                    value={generatedNote.category}
                    disabled={isSaving}
                    className={
                      generatedNoteErrors.category
                        ? "border-red-500 focus:border-red-500"
                        : ""
                    }
                    onChange={(e) => {
                      setGeneratedNote({
                        ...generatedNote,
                        category: e.target.value,
                      });
                      setGeneratedNoteErrors((prev) => ({
                        ...prev,
                        category: false,
                      }));
                    }}
                  />

                  {/* Tags */}
                  <Input
                    label="Tags"
                    value={generatedNote.tags.join(", ")}
                    disabled={isSaving}
                    className={
                      generatedNoteErrors.tags
                        ? "border-red-500 focus:border-red-500"
                        : ""
                    }
                    onChange={(e) => {
                      setGeneratedNote({
                        ...generatedNote,
                        tags: e.target.value
                          .split(",")
                          .map((tag) => tag.trim())
                          .filter(Boolean),
                      });
                      setGeneratedNoteErrors((prev) => ({
                        ...prev,
                        tags: false,
                      }));
                    }}
                  />
                </div>
              </div>
            </Card>
          )}

          {!generatedNote && !conversationId && (
            <div className="flex justify-center items-center text-2xl font-medium w-full">
              Hey {name?.charAt(0).toUpperCase() || "there"}, what would you
              like to explore today?
            </div>
          )}
        </div>

        {/* Delete Chat Confirmation Dialog */}
        <Dialog
          open={isDeleteHistoryDialogOpen}
          title="Delete Chat?"
          onClose={handleCloseDeleteHistoryDialog}
          className="min-h-auto"
        >
          <div>
            Are you sure you want to permanently delete{" "}
            <strong>
              {conversationToDelete
                ? getConversationTitle(conversationToDelete)
                : ""}
            </strong>
            ?
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={handleCloseDeleteHistoryDialog}
            >
              Cancel
            </Button>
            <Button variant="blurDanger" onClick={handleConfirmDeleteHistory}>
              Delete
            </Button>
          </div>
        </Dialog>

        <Dialog
          open={Boolean(pendingAction)}
          title="Confirm action"
          onClose={handleCancelAction}
          className="min-h-auto"
        >
          <div className="space-y-5">
            {/* Action description */}
            <div>
              <p className="text-sm text-gray-500">
                Are you sure you want to{" "}
                {pendingAction?.actionType === "delete_note"
                  ? "delete this note?"
                  : "update this note?"}
              </p>
            </div>

            {/* Update details */}
            {pendingAction?.actionType === "update_note" &&
              pendingAction.updates && (
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                  <p className="mb-3 text-sm font-semibold text-gray-800">
                    Proposed changes
                  </p>

                  <div className="space-y-3 text-sm">
                    <div>
                      <p className="text-xs font-medium text-gray-500">Title</p>
                      <p className="mt-1 text-gray-800">
                        {pendingAction.updates.title}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-gray-500">
                        Category
                      </p>
                      <p className="mt-1 text-gray-800">
                        {pendingAction.updates.category}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-gray-500">Tags</p>
                      <p className="mt-1 text-gray-800">
                        {pendingAction.updates.tags?.join(", ") || "None"}
                      </p>
                    </div>
                  </div>
                </div>
              )}

            {/* Buttons */}
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={handleCancelAction}
                disabled={isGenerating}
              >
                Cancel
              </Button>

              <Button
                type="button"
                onClick={handleConfirmAction}
                disabled={isGenerating}
              >
                {isGenerating ? "Processing..." : "Confirm"}
              </Button>
            </div>
          </div>
        </Dialog>
      </div>

      {/* Mode Selector / Prompt Composer */}
      <Card className="flex flex-col scrollbar-none md:absolute md:bottom-0 md:left-0 md:right-0 md:p-3 md:mt-5">
        <div className="flex justify-end items-center">
          <div className="border rounded-xl border-gray-200 bg-white w-[-webkit-fill-available] flex flex-col md:flex-row items-center gap-3 p-2">
            <div className="flex-1">
              <Textarea
                placeholder={
                  mode === "ask"
                    ? "Ask something about your notes..."
                    : "Create a note on anything..."
                }
                rows={1}
                value={prompt}
                disabled={isGenerating}
                onChange={(e) => {
                  setPrompt(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();

                    if (!isGenerating && prompt.trim()) {
                      handleGenerate();
                    }
                  }
                }}
                className="resize-none border-0 shadow-none focus:ring-0 scrollbar-hide text-xl p-0 mb-0"
              />
            </div>

            <div className="rounded-xl bg-gray-200 text-black min-w-max w-max h-fit p-1">
              <Button
                type="button"
                title="Ask questions about your notes"
                disabled={isGenerating}
                onClick={() => handleModeChange("ask")}
                variant="transWhite"
                className={`rounded-lg px-5 py-3 text-sm font-medium transition ${
                  mode === "ask"
                    ? "bg-white hover:bg-white shadow-sm"
                    : "hover:text-gray-500 hover:bg-transparent"
                }`}
              >
                Ask Note
              </Button>

              <Button
                type="button"
                title="Generate notes, summaries, and more"
                disabled={isGenerating}
                onClick={() => handleModeChange("generate")}
                variant="transWhite"
                className={`rounded-lg px-5 py-3 text-sm font-medium transition ${
                  mode === "generate"
                    ? "bg-white hover:bg-white shadow-sm"
                    : "hover:text-gray-500 hover:bg-transparent"
                }`}
              >
                Generate
              </Button>
            </div>

            <Button
              type="button"
              onClick={handleGenerate}
              disabled={isGenerating || !prompt.trim()}
              variant="blurBlue"
              className="hidden sm:block shrink-0 send-btn h-[-webkit-fill-available]"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="12" y1="19" x2="12" y2="5" />
                <polyline points="5 12 12 5 19 12" />
              </svg>
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default AIAssistant;
