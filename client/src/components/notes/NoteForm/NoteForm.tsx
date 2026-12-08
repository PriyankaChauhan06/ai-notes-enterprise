import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import type { NoteFormProps } from "../../../types/note-form-props";
import { Input, Button, Textarea } from "../../../components/common/index";

function NoteForm({ onAddNote, editingNote }: NoteFormProps) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitButtonRef = useRef<HTMLButtonElement>(null);
  const isSubmittingRef = useRef(false);

  const [errors, setErrors] = useState({
    title: false,
    category: false,
    tagsInput: false,
  });

  useEffect(() => {
    if (editingNote) {
      setTitle(editingNote.title);
      setDescription(editingNote.description);
      setCategory(editingNote.category);
      setTagsInput(editingNote.tags?.join(", ") || "");
    } else {
      setTitle("");
      setDescription("");
      setCategory("");
      setTagsInput("");
    }

    setErrors({
      title: false,
      category: false,
      tagsInput: false,
    });
  }, [editingNote]);

  async function handleSubmit() {
    // Prevent multiple submissions
    if (isSubmittingRef.current) return;

    const newErrors = {
      title: !title.trim(),
      category: !category.trim(),
      tagsInput: !tagsInput.trim(),
    };

    setErrors(newErrors);

    const emptyFields = Object.entries(newErrors)
      .filter(([_, isEmpty]) => isEmpty)
      .map(([field]) => field);

    if (emptyFields.length > 0) {
      toast.error(`Please fill ${emptyFields.join(", ")} fields`);
      return;
    }

    const tags = tagsInput
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      await onAddNote(title.trim(), description.trim(), category.trim(), tags);

      // Reset form after successful submission
      setTitle("");
      setDescription("");
      setCategory("");
      setTagsInput("");

      setErrors({
        title: false,
        category: false,
        tagsInput: false,
      });

      submitButtonRef.current?.focus();
    } catch (error) {
      console.error("Error submitting note:", error);
      toast.error("Failed to save note. Please try again.");
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        handleSubmit();
      }}
    >
      <div className="custom-scrollbar overflow-y-auto overflow-x-hidden h-96">
        <Input
          label="Title"
          placeholder="Enter note title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setErrors((prev) => ({ ...prev, title: false }));
          }}
          className={errors.title ? "border-red-500 focus:border-red-500" : ""}
        />

        <Textarea
          label="Description"
          placeholder="Write your note..."
          rows={7}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <Input
          label="Category"
          placeholder="react, JavaScript, DevOps, Database, Security, Auth"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setErrors((prev) => ({ ...prev, category: false }));
          }}
          className={
            errors.category ? "border-red-500 focus:border-red-500" : ""
          }
        />

        <Input
          label="Tags"
          placeholder="react, hooks, interview"
          value={tagsInput}
          onChange={(e) => {
            setTagsInput(e.target.value);
            setErrors((prev) => ({ ...prev, tagsInput: false }));
          }}
          className={
            errors.tagsInput ? "border-red-500 focus:border-red-500" : ""
          }
        />

        <p className="text-xs text-gray-500">
          Separate multiple tags with commas.
        </p>
      </div>

      <div className="flex justify-end">
        <Button
          ref={submitButtonRef}
          type="submit"
          variant="blurBlue"
          disabled={isSubmitting}
        >
          {isSubmitting
            ? "Saving..."
            : editingNote
              ? "Update Note"
              : "Add Note"}
        </Button>
      </div>
    </form>
  );
}

export default NoteForm;
