export type TabId = 'wallet' | 'sections' | 'subscriptions' | 'credits';

export type SectionIcon =
  | 'home'
  | 'heart'
  | 'wallet'
  | 'car'
  | 'shopping'
  | 'utensils'
  | 'phone'
  | 'gift'
  | 'briefcase'
  | 'star'
  | 'bookmark'
  | 'layers';

export interface ExpenseSection {
  id: string;
  name: string;
  icon: SectionIcon;
  builtIn?: boolean;
  createdAt: string;
}

export interface Expense {
  id: string;
  sectionId: string;
  title: string;
  amount: number;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  note?: string;
  createdAt: string;
}

export interface ExtraIncome {
  id: string;
  title: string;
  amount: number;
  date: string;
  monthKey: string;
  createdAt: string;
}

export type SubscriptionCycle = 'monthly' | 'yearly';

export interface Subscription {
  id: string;
  name: string;
  amount: number;
  cycle: SubscriptionCycle;
  startDate: string; // YYYY-MM-DD
  active: boolean;
  note?: string;
  createdAt: string;
}

export type CreditDirection = 'owe_them' | 'owed_to_me';

export interface CreditTransaction {
  id: string;
  amount: number;
  type: 'payment' | 'addition';
  date: string;
  note?: string;
}

export interface CreditEntry {
  id: string;
  personName: string;
  direction: CreditDirection;
  initialAmount: number;
  date: string; // YYYY-MM-DD
  note?: string;
  transactions: CreditTransaction[];
  settled: boolean;
  settledAt?: string;
  createdAt: string;
}

export interface AppState {
  version: 1;
  defaultSalary: number;
  monthlySalaries: Record<string, number>;
  currency: string;
  pinCode: string | null;
  sections: ExpenseSection[];
  expenses: Expense[];
  extraIncomes: ExtraIncome[];
  subscriptions: Subscription[];
  credits: CreditEntry[];
}
