export interface IRealtimeTelemetryGateway {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;
  on(eventName: string, callback: (...args: unknown[]) => void): void;
  off(eventName: string, callback?: (...args: unknown[]) => void): void;
}
