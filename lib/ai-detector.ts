// AI Detector engine: an open RoBERTa text classifier (Fakespot, Apache-2.0) run with ONNX Runtime Web
// in the visitor's browser. The pasted text is never sent anywhere; only the model is downloaded, once.
import type { TextClassificationPipeline } from "@huggingface/transformers";

export const MODEL_ID = "Lynote/fakespot-ai-roberta-base-ai-text-detection-v1-browser";
// The fp32 ONNX file of that repository, 498,861,222 bytes. Reported in the UI before the download starts.
export const MODEL_BYTES = 498861222;
// The model's first output label is the AI class (its card's own example reads LABEL_0 as AI generated).
const AI_LABEL_INDEX = 0;
const MAX_PIECE_CHARS = 1800;

export type Mark = "ai" | "human" | "mixed";
export type SentenceScore = { text: string; start: number; end: number; ai: number; mark: Mark };
export type Detection = {
  overall: number;
  sentences: SentenceScore[];
  words: number;
  short: boolean;
  counts: Record<Mark, number>;
  model: string;
};

export type Progress = (fraction: number, stage: "download" | "load" | "score") => void;

let pipelinePromise: Promise<TextClassificationPipeline> | null = null;

export function loadModel(onProgress?: Progress): Promise<TextClassificationPipeline> {
  if (!pipelinePromise) {
    pipelinePromise = (async () => {
      onProgress?.(0, "download");
      const { pipeline, env, TextClassificationPipeline: TCP } = await import("@huggingface/transformers");
      env.allowLocalModels = false;
      const run = pipeline as unknown as (task: string, model: string, options?: Record<string, unknown>) => Promise<TextClassificationPipeline>;
      const instance = await run("text-classification", MODEL_ID, {
        dtype: "fp32",
        progress_callback: (event: { status?: string; file?: string; progress?: number; loaded?: number; total?: number; name?: string }) => {
          if (event.file && event.file.endsWith(".onnx") && typeof event.progress === "number") onProgress?.(Math.min(0.89, event.progress / 100), "download");
          else if (event.status === "done" && event.file && event.file.endsWith(".onnx")) onProgress?.(0.9, "download");
        },
      });
      onProgress?.(0.95, "load");
      // Warm up so the first real sentence does not carry the graph build.
      await instance("The detector is ready.");
      onProgress?.(1, "load");
      return instance;
    })().catch((error) => {
      pipelinePromise = null;
      throw error;
    });
  }
  return pipelinePromise;
}

/** Splits prose into sentences, keeping each one's offsets in the original text. */
export function splitSentences(text: string): SentenceScore[] {
  const out: SentenceScore[] = [];
  const boundary = /([.!?…]+["'\u201d\u2019)\]]?)(\s+)(?=["'\u201c(]?[A-Z0-9])/g;
  let start = 0;
  const push = (end: number) => {
    const raw = text.slice(start, end);
    const leading = raw.length - raw.trimStart().length;
    const body = raw.trim();
    if (body) out.push({ text: body, start: start + leading, end: start + raw.trimEnd().length, ai: 0, mark: "human" });
  };
  let match: RegExpExecArray | null;
  while ((match = boundary.exec(text))) {
    const end = match.index + match[1].length;
    if (end - start < MAX_PIECE_CHARS) {
      push(end);
      start = match.index + match[0].length;
    }
  }
  push(text.length);
  return out;
}

function softmax(values: Float32Array | number[]): number[] {
  const top = Math.max(...values);
  const exps = Array.from(values, (value) => Math.exp(value - top));
  const sum = exps.reduce((total, value) => total + value, 0);
  return exps.map((value) => value / sum);
}

export function markFor(ai: number): Mark {
  if (ai >= 0.65) return "ai";
  if (ai <= 0.4) return "human";
  return "mixed";
}

export function classify(ai: number): string {
  const mark = markFor(ai);
  return mark === "ai" ? "strong AI signal: likely AI" : mark === "human" ? "weak AI signal: likely human" : "mixed signal";
}

export const MAX_WORDS = 20000;

/** Scores every sentence; long sentences are split into pieces and averaged. */
export async function detect(
  text: string,
  model: TextClassificationPipeline,
  onProgress?: (fraction: number) => void,
): Promise<Detection> {
  const sentences = splitSentences(text);
  const pieces = sentences.map((sentence) => {
    const words = sentence.text.split(/\s+/);
    const size = Math.max(40, Math.ceil(words.length / Math.ceil(sentence.text.length / MAX_PIECE_CHARS)));
    const groups: string[] = [];
    for (let index = 0; index < words.length; index += size) groups.push(words.slice(index, index + size).join(" "));
    return groups;
  });
  const flat = pieces.flat();
  const scores: number[][] = [];
  const BATCH = 8;
  for (let index = 0; index < flat.length; index += BATCH) {
    // This model names its classes "AI" and "Human" (no LABEL_0/1): ask for both
    // and read the AI class by name. Without topk the pipeline answers only the
    // winning class, which cannot be turned into a probability.
    const results = (await model(flat.slice(index, index + BATCH), { top_k: 2 })) as unknown as Array<Array<{ label: string; score: number }>>;
    for (const result of results) {
      const vector = Array.isArray(result) ? result : [result];
      const ai = vector.find((entry) => /^(?:LABEL_0|AI)$/i.test(entry.label.trim()));
      const human = vector.find((entry) => /^(?:LABEL_1|HUMAN)$/i.test(entry.label.trim()));
      scores.push([ai ? ai.score : human ? 1 - human.score : 0.5]);
    }
    onProgress?.(Math.min(1, (index + BATCH) / flat.length));
  }
  let cursor = 0;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  let weighted = 0;
  const scored = sentences.map((sentence, sentenceIndex) => {
    const own = scores.slice(cursor, cursor + pieces[sentenceIndex].length);
    cursor += pieces[sentenceIndex].length;
    const ai = own.reduce((total, [value]) => total + value, 0) / own.length;
    weighted += ai * sentence.text.length;
    return { ...sentence, ai, mark: markFor(ai) };
  });
  const total = scored.reduce((sum, sentence) => sum + sentence.text.length, 0);
  const overall = total ? weighted / total : 0;
  const counts = { ai: 0, human: 0, mixed: 0 };
  for (const sentence of scored) counts[sentence.mark] += 1;
  return { overall, sentences: scored, words, short: words < 40, counts, model: "RoBERTa (Fakespot)" };
}

export const percent = (value: number) => `${Math.round(value * 100)}%`;

export function wordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}
