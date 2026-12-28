export interface PortfolioEsejeRow {
  index: number;
  bookTitle: string;
  author: string;
  essayId: string;
  essayTitle: string;
  essayUrl: string;
  category: string;
  source: string;
  points: number;
}

/** One row of the "Crossfertilizace" sheet, columns B–I, as text. */
export interface PortfolioCrossRow {
  kind: string;
  team: string;
  dateTime: string;
  coach: string;
  topic: string;
  goal: string;
  takeaway: string;
  learningContract: string;
}
