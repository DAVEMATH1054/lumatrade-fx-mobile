
export type AccountMode = 'DEMO' | 'REAL';

export interface User {
  pk: number;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  telegram_number?: string;
  mt5_linked?: boolean;
  telegram_linked?: boolean;
  telegram_username?: string;
}

export interface UserDetails extends User {}

export interface TokenObtainPair {
  access: string;
  refresh: string;
}

/* Added AuthTokenResponse and LoginResponse to fix compilation errors in AuthContext */
export interface AuthTokenResponse extends TokenObtainPair {}

export interface LoginResponse extends AuthTokenResponse {
  user: User;
}

export interface Trade {
  id: number;
  symbol: string;
  side: 'BUY' | 'SELL';
  lot: string;
  entry_price?: string;
  close_price?: string;
  profit?: string;
  status: string;
  opened_at?: string;
  closed_at?: string;
  order_ticket?: number;
  position_ticket?: number;
}

export interface TradeHistory {
  id: number;
  symbol: string;
  side: string;
  lot: string;
  status: string;
  order_ticket?: number;
  entry_price?: string;
  close_price?: string;
  profit?: string;
  opened_at?: string;
  closed_at?: string;
}

export interface MarketData {
  symbol: string;
  bid: number;
  ask: number;
  timestamp: string;
}

export interface SecurityEvent {
  id: number;
  event_type: string;
  success: boolean;
  detail: string;
  ip_address?: string;
  created_at: string;
}

/* Added SecurityActivity to fix compilation error in AuditScreen */
export interface SecurityActivity extends SecurityEvent {}

/* Added NewsArticle to fix compilation error in NewsScreen */
export interface NewsArticle {
  id: number;
  title: string;
  summary: string;
  category: string;
  impact: 'HIGH' | 'MEDIUM' | 'LOW';
  published_at: string;
  source: string;
  symbol_linked?: string;
}

export interface ChatRequest {
  message: string;
  context?: Record<string, any>;
}

export interface ChatResponse {
  response: string;
  status: string;
}

export interface MT5ConnectRequest {
  login: string;
  password?: string;
  server: string;
}

export interface MT5Position {
  ticket: number;
  symbol: string;
  type: 'BUY' | 'SELL';
  volume: number;
  open_price: number;
  current_price: number;
  close_price?: number;
  profit: number;
  swap: number;
  commission: number;
  time: string;
  close_time?: string;
  mode?: AccountMode;
}
