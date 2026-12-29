// Measures the detector's engine on the site's own samples with the real model,
// independently of the browser: the human passage must score human, the AI
// passage AI, the mixed passage in between. Prints one MEASURE line per passage.
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../lib/samples.ts", import.meta.url), "utf8");
const between = (name) => {
  const start = src.indexOf(`const ${name} =`) >= 0 ? src.indexOf(`const ${name} =`) : src.indexOf(`const ${name}=`);
  const open = src.indexOf("`", start);
  return src.slice(open + 1, src.indexOf("`", open + 1));
};
const passages = { human: between("HUMAN"), ai: between("AI") };
passages.mixed = `${passages.ai}\n\n${passages.human}`;
const bounds = { human: [0, 0.4], mixed: [0.35, 0.75], ai: [0.65, 1] };

const { pipeline, env } = await import("@huggingface/transformers");
env.allowLocalModels = false;
const model = await pipeline("text-classification", "Lynote/fakespot-ai-roberta-base-ai-text-detection-v1-browser", { dtype: "fp32" });
// An independent sentence split: terminal punctuation followed by a space.
const splitSentences = (text) => text.match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];

let failed = false;
for (const [name, text] of Object.entries(passages)) {
  const sentences = splitSentences(text);
  const out = await model(sentences, { top_k: 2 });
  const score = (vector) => { const v = Array.isArray(vector) ? vector : [vector]; const ai = v.find((e) => /^(?:LABEL_0|AI)$/i.test(e.label.trim())); const hu = v.find((e) => /^(?:LABEL_1|HUMAN)$/i.test(e.label.trim())); return ai ? ai.score : 1 - hu.score; };
  const scores = (Array.isArray(out[0]) ? out : [out]).map(score);
  const overall = scores.reduce((a, b) => a + b, 0) / scores.length;
  const [lo, hi] = bounds[name];
  const ok = overall >= lo && overall <= hi;
  if (!ok) failed = true;
  console.log(`MEASURE {"name":"${name} passage AI score","ok":${ok},"value":${overall.toFixed(3)},"unit":"0-1","detail":"bounds ${lo}..${hi}, ${sentences.length} sentences"}`);
}
process.exit(failed ? 1 : 0);
