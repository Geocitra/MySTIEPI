export interface WalkthroughStep {
  target?: string;
  title: string;
  description: string;
}

export interface WalkthroughGuide {
  id: string;
  pageTitle: string;
  steps: WalkthroughStep[];
}
