export type SampleKey = "human" | "ai" | "mixed";
export type Passage = { key: SampleKey; titleKey: "sampleHumanTitle" | "sampleAiTitle" | "sampleMixedTitle"; text: string };

const HUMAN = `I almost missed the bus again this morning because I could not find my left shoe. It was in the fridge. I am not going to explain how it got there, but my roommate has not stopped laughing about it since Tuesday. The driver knows me by now and just sighs when he sees me running down the street with one shoe on and a piece of toast in my mouth. Honestly, I think he waits an extra ten seconds on purpose. One day I will be an organised adult who puts shoes where shoes belong. Today is not that day, and tomorrow does not look promising either.`;

const AI = `Renewable energy has emerged as a pivotal component of the global strategy to mitigate climate change. Solar and wind power installations have expanded rapidly over the past decade, driven by declining costs and supportive government policies. However, the intermittent nature of these sources presents significant challenges for grid stability and energy storage. Continued investment in battery technology and modernised transmission infrastructure will be essential to ensure a reliable transition toward a sustainable energy future.`;

export const SAMPLES: Passage[] = [
  { key: "human", titleKey: "sampleHumanTitle", text: HUMAN },
  { key: "ai", titleKey: "sampleAiTitle", text: AI },
  { key: "mixed", titleKey: "sampleMixedTitle", text: `${AI}\n\n${HUMAN}` },
];

export const OPENING_SAMPLE = SAMPLES[0].text;
