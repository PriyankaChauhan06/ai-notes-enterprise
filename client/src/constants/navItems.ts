import { LayoutDashboard, NotebookPen, Bot } from "lucide-react";

export const navItems = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
    description: "Note Summary and Insights",
  },
  {
    label: "Notes",
    path: "/notes",
    icon: NotebookPen,
    description: "View your Notes",
  },
  {
    label: "AI Assistant",
    path: "/ai-assistant",
    icon: Bot,
    description:
      "Ask questions, generate notes, and manage your knowledge with AI",
  },
];
