import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthenticationStorage, type SessionRecord, type SessionStore } from '@nestjs/authentication';
import { Redis } from 'ioredis';

type StoredSession = Omit<SessionRecord, 'createdAt' | 'expiresAt' | 'lastActiveAt' | 'extra'> & {
  createdAt: string;
  expiresAt: string;
  lastActiveAt: string;
};

@Injectable()
export class RedisSessionStore implements SessionStore, OnModuleDestroy {
  private readonly redis: Redis;

  constructor(config: ConfigService, storage: AuthenticationStorage) {
    this.redis = new Redis(config.get<string>('REDIS_URL') || 'redis://127.0.0.1:6379');
    storage.registerSource({ sessions: this });
  }

  async onModuleDestroy() {
    await this.redis.quit();
  }

  async getSession(id: string) {
    const raw = await this.redis.get(this.sessionKey(id));
    return raw ? revive(raw) : undefined;
  }

  async createSession(record: SessionRecord) {
    const ttl = ttlSeconds(record.expiresAt);
    const payload = serialize(record);
    const pipeline = this.redis.pipeline();
    pipeline.set(this.sessionKey(record.id), payload, 'EX', ttl);
    pipeline.sadd(this.userKey(record.userId), record.id);
    pipeline.expire(this.userKey(record.userId), ttl);
    await pipeline.exec();
  }

  async touchSession(id: string, lastActiveAt: Date) {
    const current = await this.getSession(id);
    if (!current || current.lastActiveAt >= lastActiveAt) return;
    const next = { ...current, lastActiveAt };
    await this.redis.eval(
      `if redis.call('EXISTS', KEYS[1]) == 0 then return 0 end
       redis.call('SET', KEYS[1], ARGV[1], 'KEEPTTL', 'XX')
       return 1`,
      1,
      this.sessionKey(id),
      serialize(next),
    );
  }

  async deleteSession(id: string) {
    const current = await this.getSession(id);
    const removed = await this.redis.del(this.sessionKey(id));
    if (current) await this.redis.srem(this.userKey(current.userId), id);
    return removed > 0;
  }

  async listUserSessions(userId: string) {
    const ids = await this.redis.smembers(this.userKey(userId));
    const sessions: SessionRecord[] = [];
    for (const id of ids) {
      const session = await this.getSession(id);
      if (session) sessions.push(session);
      else await this.redis.srem(this.userKey(userId), id);
    }
    return sessions;
  }

  async deleteUserSessions(userId: string) {
    const ids = await this.redis.smembers(this.userKey(userId));
    if (ids.length > 0) {
      await this.redis.del(...ids.map((id) => this.sessionKey(id)));
    }
    await this.redis.del(this.userKey(userId));
  }

  private sessionKey(id: string) {
    return `rhoku:session:${id}`;
  }

  private userKey(userId: string) {
    return `rhoku:user-sessions:${userId}`;
  }
}

function serialize(record: SessionRecord) {
  const stored: StoredSession = {
    id: record.id,
    userId: record.userId,
    createdAt: record.createdAt.toISOString(),
    expiresAt: record.expiresAt.toISOString(),
    lastActiveAt: record.lastActiveAt.toISOString(),
    mfa: record.mfa,
    metadata: record.metadata,
  };
  return JSON.stringify(stored);
}

function revive(raw: string): SessionRecord {
  const stored = JSON.parse(raw) as StoredSession;
  return {
    ...stored,
    createdAt: new Date(stored.createdAt),
    expiresAt: new Date(stored.expiresAt),
    lastActiveAt: new Date(stored.lastActiveAt),
  };
}

function ttlSeconds(expiresAt: Date) {
  return Math.max(1, Math.ceil((expiresAt.getTime() - Date.now()) / 1000));
}
