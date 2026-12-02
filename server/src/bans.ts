export type BanSeverity = 'temp' | 'permanent';

export interface BanRecord {
  key: string; // deviceId or ipHash (never raw IP or PII)
  reason: string;
  severity: BanSeverity;
  createdAt: number;
  expiresAt: number | null; // null = permanent
}

export interface BanStore {
  get(key: string): BanRecord | null;
  set(record: BanRecord): void;
  expire(key: string): void;
  listBans(): BanRecord[];
}

export class InMemoryBanStore implements BanStore {
  private bans: Map<string, BanRecord> = new Map();

  public get(key: string): BanRecord | null {
    const record = this.bans.get(key);
    if (!record) return null;

    if (record.expiresAt !== null && Date.now() >= record.expiresAt) {
      this.bans.delete(key);
      return null;
    }

    return record;
  }

  public set(record: BanRecord): void {
    this.bans.set(record.key, record);
  }

  public expire(key: string): void {
    this.bans.delete(key);
  }

  public listBans(): BanRecord[] {
    const now = Date.now();
    const active: BanRecord[] = [];
    for (const [k, record] of this.bans.entries()) {
      if (record.expiresAt !== null && now >= record.expiresAt) {
        this.bans.delete(k);
      } else {
        active.push(record);
      }
    }
    return active;
  }
}

export const banStore: BanStore = new InMemoryBanStore();
