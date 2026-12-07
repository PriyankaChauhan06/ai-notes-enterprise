import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Button,
  Card,
  Dialog,
  Input,
  Select,
} from "../components/common/index";
import type { Note } from "../types/note";
import NoteForm from "../components/notes/NoteForm/NoteForm";
import { useNotesContext } from "../contexts/NotesContext";

function Notes() {
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [isNoteDialogOpen, setIsNoteDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [noteToDelete, setNoteToDelete] = useState<Note | null>(null);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  const { notes, categories, addNote, updateNote, deleteNote, toggleFavorite } =
    useNotesContext();

  const [selectedCategory, setSelectedCategory] = useState(categories[0]);

  const handleEditNote = (note: Note) => {
    setEditingNote(note);
    setIsNoteDialogOpen(true);
  };

  const handleSaveNote = async (
    title: string,
    description: string,
    category: string,
    tags: string[],
  ) => {
    try {
      if (editingNote) {
        await updateNote({
          ...editingNote,
          title,
          description,
          category,
          tags,
        });
        // toast.success("Note updated successfully.");
      } else {
        await addNote({
          title,
          description,
          category,
          tags,
          source: "manual",
        });
        // toast.success("Note created successfully.");
      }

      setIsNoteDialogOpen(false);
      setEditingNote(null);
    } catch (error) {
      console.error("Save note error:", error);
      toast.error("Failed to save note.");
    }
  };

  const handleOpenDeleteDialog = (note: Note) => {
    setNoteToDelete(note);
    setIsDeleteDialogOpen(true);
  };

  const handleCloseDeleteDialog = () => {
    setIsDeleteDialogOpen(false);
    setNoteToDelete(null);
  };

  const handleConfirmDelete = async () => {
    if (!noteToDelete) return;

    try {
      await deleteNote(noteToDelete.id);

      if (editingNote?.id === noteToDelete.id) {
        setEditingNote(null);
        setIsNoteDialogOpen(false);
      }

      handleCloseDeleteDialog();

      // toast.success("Note deleted successfully.");
    } catch (error) {
      console.error("Delete note error:", error);
      toast.error("Failed to delete note.");
    }
  };

  const filteredNotes = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return notes.filter((note) => {
      const matchesSearch =
        !normalizedSearch ||
        note.title.toLowerCase().includes(normalizedSearch) ||
        note.description.toLowerCase().includes(normalizedSearch) ||
        note.tags?.some((tag) => tag.toLowerCase().includes(normalizedSearch));

      const matchesFavorite = !showFavoritesOnly || note.isFavorite;

      const matchesCategory =
        selectedCategory === categories[0] ||
        note.category === selectedCategory;

      return matchesSearch && matchesFavorite && matchesCategory;
    });
  }, [notes, searchTerm, showFavoritesOnly, selectedCategory, categories]);

  useEffect(() => {
    if (categories.length > 0 && !categories.includes(selectedCategory)) {
      setSelectedCategory(categories[0]);
    }
  }, [categories, selectedCategory]);

  return (
    <>
      <div className="flex h-full min-h-0 flex-col">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between mb-3">
          <Card className="w-[-webkit-fill-available] p-3">
            <div className="flex justify-between items-center">
              <div className="flex w-full mr-4">
                <Select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  options={categories.map((category) => ({
                    label: category,
                    value: category,
                  }))}
                  className="mr-4 w-40"
                />

                <Input
                  placeholder="Search notes..."
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-lg mb-0"
                />
              </div>

              <div className="flex items-center gap-2 p-3 mr-3">
                <span className="font-medium text-gray-700 xl:block md:hidden">
                  Favorites
                </span>

                <button
                  type="button"
                  role="switch"
                  aria-checked={showFavoritesOnly}
                  title={
                    showFavoritesOnly ? "Show All Notes" : "Show Favorites Only"
                  }
                  onClick={() => setShowFavoritesOnly((current) => !current)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                    showFavoritesOnly ? "bg-blue-600" : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-200 ${
                      showFavoritesOnly ? "translate-x-5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>

              <Button
                variant="blurBlue"
                onClick={() => {
                  setEditingNote(null);
                  setIsNoteDialogOpen(true);
                }}
                className="min-w-max"
              >
                + New Note
              </Button>
            </div>
          </Card>
        </div>

        {/* Notes */}
        <div className="min-h-0 flex-1 custom-scrollbar overflow-y-auto overflow-x-hidden">
          <div className="grid grid-cols-1 gap-5 pb-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredNotes.map((note) => (
              <Card key={note.id} className="flex flex-col h-58">
                <div className="flex items-center justify-between">
                  <h3
                    className="text-lg line-clamp-1 font-semibold"
                    title={note.title}
                  >
                    {note.title}
                  </h3>
                  {/* Favorite */}
                  <Button
                    title={
                      note.isFavorite
                        ? "Remove from Favorites"
                        : "Add to Favorites"
                    }
                    variant="transparent"
                    className="hover:bg-gray-200 text-black p-0 text-xl"
                    onClick={() => toggleFavorite(note.id)}
                  >
                    {note.isFavorite ? "⭐" : "☆"}
                  </Button>
                </div>

                <p className="mt-2 line-clamp-4 text-base text-gray-600">
                  {note.description}
                </p>

                <div className="mt-auto flex justify-end gap-3">
                  {/* Edit */}
                  <Button
                    variant="blurBlue"
                    onClick={() => handleEditNote(note)}
                  >
                    Edit
                  </Button>

                  {/* Delete */}
                  <Button
                    variant="blurDanger"
                    onClick={() => handleOpenDeleteDialog(note)}
                  >
                    Delete
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Create / Edit Note Dialog */}
        <Dialog
          open={isNoteDialogOpen}
          title={editingNote ? "Edit Note" : "Create Note"}
          onClose={() => {
            setIsNoteDialogOpen(false);
            setEditingNote(null);
          }}
          scrollable
        >
          <NoteForm editingNote={editingNote} onAddNote={handleSaveNote} />
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog
          open={isDeleteDialogOpen}
          title="Delete Note?"
          onClose={handleCloseDeleteDialog}
          className="min-h-auto"
        >
          <div>
            Are you sure you want to delete{" "}
            <strong>{noteToDelete?.title}</strong>?
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <Button variant="secondary" onClick={handleCloseDeleteDialog}>
              Cancel
            </Button>
            <Button variant="blurDanger" onClick={handleConfirmDelete}>
              Delete
            </Button>
          </div>
        </Dialog>
      </div>
    </>
  );
}

export default Notes;
