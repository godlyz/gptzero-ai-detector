"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { TextClassificationPipeline } from "@huggingface/transformers";
import { classify, detect, loadModel, percent, wordCount, type Detection, type SentenceScore } from "@/lib/ai-detector";
import { SAMPLES } from "@/lib/samples";
import type { UiStrings } from "@/lib/ui-strings";

type Phase = "download" | "load" | "score" | "import" | null;
type Failure = { kind: "load" | "run" | "empty" | "too_long" | "script" | "stopped" };

const sentenceTotal = (value: string) => value.split(/(?<=[.!?])\s+/).filter((part) => part.trim()).length;
const fmt = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));

export function AIDetectorTool({ ui, showSamples = true }: { ui: UiStrings; showSamples?: boolean }) {
  const [text, setText] = useState("");
  const [previous, setPrevious] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "working" | "success" | "error">("idle");
  const [result, setResult] = useState<Detection | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [phase, setPhase] = useState<Phase>(null);
  const [progress, setProgress] = useState(0);
  const [scored, setScored] = useState(0);
  const [total, setTotal] = useState(0);
  const [copied, setCopied] = useState(false);
  const pipeline = useRef<TextClassificationPipeline | null>(null);
  const pending = useRef<Promise<TextClassificationPipeline> | null>(null);
  const cancelled = useRef(false);
  const runId = useRef(0);
  const words = wordCount(text);
  const empty = words === 0;
  const overLimit = words > 20000;

  const load = useCallback((onProgress: Parameters<typeof loadModel>[0]) => {
    if (pipeline.current) return Promise.resolve(pipeline.current);
    if (!pending.current) {
      pending.current = loadModel(onProgress)
        .then((instance) => { pipeline.current = instance; return instance; })
        .finally(() => { pending.current = null; });
    }
    return pending.current;
  }, []);

  const run = useCallback(async (value?: string) => {
    const source = value ?? text;
    const sourceWords = wordCount(source);
    if (sourceWords === 0) { setFailure({ kind: "empty" }); setState("error"); setResult(null); return; }
    if (sourceWords > 20000) { setFailure({ kind: "too_long" }); setState("error"); return; }
    const id = ++runId.current;
    cancelled.current = false;
    setFailure(null); setResult(null); setCopied(false);
    setState("working"); setProgress(0.01); setScored(0);
    setPhase(pipeline.current ? "score" : "download");
    const live = () => id === runId.current && !cancelled.current;
    try {
      const model = await load((fraction, stage) => { if (live()) { setProgress(Math.max(fraction, 0.01)); setPhase(stage); } });
      if (!live()) return;
      setPhase("score");
      const detection = await detect(source, model, (fraction) => { if (live()) { setProgress(0.05 + fraction * 0.95); setScored(Math.round(fraction * sentenceTotal(source))); } });
      if (!live()) return;
      setResult(detection); setProgress(1); setPhase(null); setState("success");
    } catch (error) {
      if (!live()) return;
      const message = String((error as Error)?.message ?? error);
      const isStop = cancelled.current || /aborted|Abort/i.test(message);
      const isScript = /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(message);
      setFailure(isStop ? { kind: "stopped" } : pipeline.current ? { kind: "run" } : { kind: isScript ? "script" : "load" });
      setPhase(null); setState("error");
    }
  }, [text, load]);


  const stop = () => {
    if (state !== "working") return;
    cancelled.current = true; runId.current += 1;
    setFailure({ kind: "stopped" }); setPhase(null); setState("error");
  };

  const applySample = (sample: (typeof SAMPLES)[number]) => {
    if (state === "working") return;
    // A sample shows the tool's own result: load it and run the check at once.
    setPrevious(text); setText(sample.text); setResult(null); setFailure(null);
    void run(sample.text);
  };
  const undo = () => { if (previous === null) return; setText(previous); setPrevious(null); };
  const clear = () => { if (state === "working") return; setPrevious(text); setText(""); setResult(null); setFailure(null); };

  const download = () => {
    if (!result) return;
    const lines = [
      `${ui.toolLabel}: ${ui.overallLabel} ${percent(result.overall)}`,
      classify(result.overall),
      fmt(ui.countsLine, { ...result.counts }),
      `${fmt(ui.wordCount, { count: result.words })}`,
      "",
      ...result.sentences.map((sentence) => `[${percent(sentence.ai)}] ${sentence.text}`),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "ai-detector-report.txt";
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const copy = async () => {
    if (!result) return;
    try { await navigator.clipboard.writeText(`${ui.overallLabel}: ${percent(result.overall)} (${classify(result.overall)}). ${fmt(ui.countsLine, { ...result.counts })}.`); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { setCopied(false); }
  };

  const stageLabel = phase === "download" ? ui.downloading : phase === "load" ? ui.loadingModel : phase === "import" ? ui.loadingModel : phase === "score" ? fmt(ui.scoredOf, { done: scored, total }) : "";

  return (
    <div className="aid-tool" data-capability="ai-detector" data-operation="to-detect" data-state={state} data-error={failure?.kind ?? undefined} data-task-reason={failure?.kind ?? undefined}>
      <div className="aid-io">
        <div className="aid-input">
          <div className="aid-input-head">
            <label htmlFor="tool-text">{ui.textLabel}</label>
            <span className="aid-count">{fmt(ui.wordCount, { count: words })}</span>
          </div>
          <textarea id="tool-text" data-tool-input="source" name="text" value={text} placeholder={ui.textPlaceholder}
            spellCheck={false} lang="en" rows={5} onChange={(event) => { setText(event.target.value); setPrevious(null); setResult(null); setFailure(null); }} />
          <div className="aid-input-foot">
            <button type="button" className="aid-quiet" onClick={clear} aria-disabled={empty || state === "working"}>{ui.clear}</button>
            {previous !== null ? <button type="button" className="aid-quiet" onClick={undo}>{ui.undo}</button> : null}
            <span className="aid-note">{fmt(ui.downloadModel, { size: Math.round(498861222 / 1e6) })}</span>
          </div>
        </div>
        <div className="aid-run">
          {state === "working" ? (
            <div className="aid-working" role="status" aria-live="polite">
              <div className="aid-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label={stageLabel}>
                <span style={{ width: `${Math.max(2, progress * 100)}%` }} />
              </div>
              <p>{stageLabel}</p>
              <button type="button" className="aid-secondary" onClick={stop}>{ui.stop}</button>
            </div>
          ) : (
            <button type="button" className="ss-primary aid-detect" onClick={() => run()} data-jtbd-action data-demo-run>
              {ui.detect}
            </button>
          )}
          {overLimit && state !== "working" ? <p className="aid-hint" role="alert">{fmt(ui.errorTooLong, { max: 20000 })}</p> : null}
        </div>
        <div className="aid-result">
          {state === "error" && failure ? (
            <div className="aid-error" role="alert">
              <strong>{failure.kind === "load" || failure.kind === "script" ? ui.errorLoadTitle : failure.kind === "stopped" ? ui.errorStopped : failure.kind === "empty" ? ui.pasteFirst : failure.kind === "too_long" ? fmt(ui.errorTooLong, { max: 20000 }) : ui.errorRunTitle}</strong>
              {failure.kind === "load" || failure.kind === "script" ? <p>{failure.kind === "script" ? `${ui.errorScript}. ${ui.errorLoadBody}` : ui.errorLoadBody}</p> : failure.kind === "run" ? <p>{ui.errorRunBody}</p> : null}
              {failure.kind === "load" || failure.kind === "script" || failure.kind === "run" ? <button type="button" className="aid-secondary" onClick={() => run()}>{ui.tryAgain}</button> : null}
            </div>
          ) : result ? (
            <ResultView result={result} ui={ui} copied={copied} onCopy={copy} onDownload={download} onAgain={() => { setResult(null); setState("idle"); document.getElementById("tool-text")?.focus(); }} />
          ) : null}
        </div>
      </div>
      {showSamples ? (
        <div className="aid-samples" data-shipsite-sample>
          <p className="aid-samples-title">{ui.sampleTitle}</p>
          <div className="aid-sample-list">
            {SAMPLES.map((sample) => (
              <button key={sample.key} type="button" className="aid-sample" data-demo-sample={sample.key} data-shipsite-example title={ui.loadSample} onClick={() => applySample(sample)}>
                <span>{ui[sample.titleKey]}</span>
                <span className="aid-sample-meta" data-demo-result>{fmt(ui.sampleExample, { score: sample.expect.score, counts: fmt(ui.countsLine, { ai: sample.expect.ai, mixed: sample.expect.mixed, human: sample.expect.human }) })}</span>
              </button>
            ))}
            <span className="aid-sample-credit" data-shipsite-example-credit>{ui.sampleCredit}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ResultView({ result, ui, copied, onCopy, onDownload, onAgain }: { result: Detection; ui: UiStrings; copied: boolean; onCopy: () => void; onDownload: () => void; onAgain: () => void }) {
  const verdict = result.overall >= 0.65 ? ui.verdictAi : result.overall >= 0.4 ? ui.verdictMixed : ui.verdictHuman;
  return (
    <div className="aid-outcome" data-tool-output>
      <div className="aid-score">
        <div className="aid-gauge" style={{ ["--p" as string]: percent(result.overall) }}>
          <span className="aid-gauge-value">{percent(result.overall)}</span>
          <span className="aid-gauge-label">{ui.overallLabel}</span>
        </div>
        <p className="aid-verdict">{verdict}</p>
        <p className="aid-counts">{fmt(ui.countsLine, { ...result.counts })}</p>
        {result.short ? <p className="aid-notice">{ui.shortNotice}</p> : null}
      </div>
      <div className="aid-text" lang="en">
        {result.sentences.map((sentence, index) => <SentenceMark key={index} sentence={sentence} />)}
      </div>
      <div className="aid-legend">
        <span><i className="m-ai" />{ui.legendAi}</span><span><i className="m-mixed" />{ui.legendMixed}</span><span><i className="m-human" />{ui.legendHuman}</span>
      </div>
      <div className="aid-result-actions">
        <button type="button" className="aid-secondary" onClick={onDownload}>{ui.downloadReport}</button>
        <button type="button" className="aid-secondary" onClick={onCopy}>{copied ? ui.copied : ui.copyResult}</button>
        <button type="button" className="aid-quiet" onClick={onAgain}>{ui.checkAgain}</button>
      </div>
    </div>
  );
}

function SentenceMark({ sentence }: { sentence: SentenceScore }) {
  return <><mark className={`aid-mark aid-mark-${sentence.mark}`} title={percent(sentence.ai)}>{sentence.text}</mark>{" "}</>;
}
