export type SampleKey = "human" | "ai" | "mixed";
export type Passage = { key: SampleKey; titleKey: "sampleHumanTitle" | "sampleAiTitle" | "sampleMixedTitle"; text: string; expect: { score: number; ai: number; mixed: number; human: number } };

const HUMAN = `I almost missed the bus again this morning because I could not find my left shoe. It was in the fridge, of all places. I still do not know how it got there, and my roommate has not stopped laughing since Tuesday. The driver has seen me do this three times now and just waves me on. Honestly, I think he waits those extra ten seconds on purpose. One day I will be an organised adult. Today is not that day. Tomorrow does not look promising either.`;

const AI = `Renewable energy has emerged as a pivotal component of the global strategy to mitigate climate change. Solar and wind power installations have expanded rapidly over the past decade, driven by declining costs and supportive government policies. However, the intermittent nature of these sources presents significant challenges for grid stability and energy storage. Continued investment in battery technology and modernised transmission infrastructure will be essential to ensure a reliable transition toward a sustainable energy future.`;

export const SAMPLES: Passage[] = [
  { key: "human", titleKey: "sampleHumanTitle", text: HUMAN, expect: { score: 33, ai: 0, mixed: 2, human: 6 } },
  { key: "ai", titleKey: "sampleAiTitle", text: AI, expect: { score: 99, ai: 4, mixed: 0, human: 0 } },
  { key: "mixed", titleKey: "sampleMixedTitle", text: `${AI}\n\n${HUMAN}`, expect: { score: 69, ai: 4, mixed: 2, human: 6 } },
];

export const OPENING_SAMPLE = SAMPLES[0].text;
