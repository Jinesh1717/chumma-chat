export type BanSeverity = 'temp' | 'permanent';

export interface BanRecord {
  emailHash: string;
  reason: string;
  severity: BanSeverity;
  createdAt: number;
  expiresAt: number | null; // null = permanent
}

export interface BanStore {
  getBan(emailHash: string): BanRecord | null;
  setBan(record: BanRecord): void;
  removeBan(emailHash: string): void;
  listBans(): BanRecord[];
}

export class InMemoryBanStore implements BanStore {
  private bans: Map<string, BanRecord> = new Map();

  public getBan(emailHash: string): BanRecord | null {
    const record = this.bans.get(emailHash);
    if (!record) return null;

    if (record.expiresAt !== null && Date.now() >= record.expiresAt) {
      this.bans.delete(emailHash);
      return null;
    }

    return record;
  }

  public setBan(record: BanRecord): void {
    this.bans.set(record.emailHash, record);
  }

  public removeBan(emailHash: string): void {
    this.bans.delete(emailHash);
  }

  public listBans(): BanRecord[] {
    const now = Date.now();
    const active: BanRecord[] = [];
    for (const [key, record] of this.bans.entries()) {
      if (record.expiresAt !== null && now >= record.expiresAt) {
        this.bans.delete(key);
      } else {
        active.push(record);
      }
    }
    return active;
  }
}

export const banStore: BanStore = new InMemoryBanStore();
