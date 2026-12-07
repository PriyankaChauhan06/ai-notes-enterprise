export interface AIRun {
  prompt: string;
  mode: string;
  duration: string;
  tokens: string;
  status: "success" | "failed";
}
