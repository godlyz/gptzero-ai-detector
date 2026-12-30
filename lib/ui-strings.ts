// Every word the tool writes for a visitor, by key. Client components receive them as props
// (uiStringsFor(language)); nothing here imports the site config.
export type UiStrings = typeof uiStringsEn;

export const uiStringsEn = {
  // Tool chrome
  toolLabel: "AI Detector",
  textLabel: "Your text",
  textPlaceholder: "Paste the English text you want checked",
  wordCount: "{count} words",
  sampleTag: "Sample",
  trySample: "Try a sample passage",
  loadSample: "Load this sample into the checker",
  clear: "Clear",
  undo: "Undo",
  detect: "Detect AI",
  detectReady: "Detect AI",
  checkYourText: "Check your text",
  // Site chrome
  menuLabel: "Menu",
  toolLink: "AI Detector",
  freeChecker: "Free checker",
  disclaimer:
    "The score is an estimate from an open-source model, not proof. Review anything it flags before you act on it.",
  madeWith: "Made with ShipSite",
  skipToContent: "Skip to content",
  pasteFirst: "Paste your text first",
  downloadModel: "Downloads the open-source model once ({size} MB). Your text stays on this device.",
  downloading: "Downloading the checker model",
  loadingModel: "Loading the model",
  scoring: "Scoring your sentences",
  scoredOf: "{done} of {total} sentences scored",
  stop: "Stop",
  tryAgain: "Try again",
  // Result
  overallLabel: "AI probability",
  verdictAi: "Strong AI signal: likely AI",
  verdictMixed: "Mixed signal: partly AI, partly human",
  verdictHuman: "Weak AI signal: likely human",
  countsLine: "{ai} sentences likely AI, {mixed} mixed, {human} likely human",
  shortNotice: "Under 40 words: the score is less certain on short passages.",
  markedText: "Your text with each sentence marked",
  legendAi: "Likely AI",
  legendMixed: "Mixed",
  legendHuman: "Likely human",
  reasonAi: "The model reads this sentence as machine-written",
  reasonMixed: "The model is unsure about this sentence",
  reasonHuman: "The model reads this sentence as human-written",
  copyResult: "Copy result as text",
  copied: "Copied",
  downloadReport: "Download report",
  checkAgain: "Check another text",
  // Errors
  errorLoadTitle: "The checker model could not load",
  errorLoadBody: "Check your connection and try again. Nothing was sent: the model downloads from the Hugging Face hub to this device only.",
  errorRunTitle: "The check could not finish",
  errorRunBody: "Your text is still here. Try again.",
  errorEmpty: "Paste at least one sentence to check.",
  errorTooLong: "That is more than {max} words. Check it in parts.",
  errorStopped: "Stopped. Your text is still here.",
  errorScript: "The engine script could not load",
  // Sample passages (labelled samples, shown on request)
  sampleTitle: "Sample passages",
  sampleAiTitle: "Passage likely written by AI",
  sampleHumanTitle: "Passage likely written by a person",
  sampleMixedTitle: "Passage with mixed signal",
  sampleResultFor: "Result for this sample",
  sampleExample: "About {score}% AI: {counts}",
  checkoutClosed: "Checkout is closed right now, so no plan can be bought today. The checker above the fold is free and needs no account.",
  contactFormTitle: "Send a message",
  contactName: "Your name",
  contactEmail: "Email for the reply",
  contactMessage: "Message",
contactFailed: "The message was not sent. Check your connection and try again.",
contactSend: "Send message",
contactSent: "Your message is stored. We reply to the email you gave.",
contactPending: "Sending…",
  sampleCredit: "Original sample written for AI Detector, released under the CC0 1.0 licence",
  monthly: "Monthly",
  yearly: "Yearly",
};

export type Language = string;

export function uiStringsFor(language?: Language): UiStrings {
  // English only for now; a translation fills the same keys.
  void language;
  return uiStringsEn;
}

export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? `{${key}}`));
}