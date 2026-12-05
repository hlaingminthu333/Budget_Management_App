import { db } from '../database';
import { LOCAL_USER_ID, type Transaction } from '../../types/models';

export interface ITransactionRepository {
  listAll(userId?: string): Promise<Transaction[]>;
  listByDateRange(startISO: string, endISO: string, userId?: string): Promise<Transaction[]>;
  getById(id: string): Promise<Transaction | undefined>;
  save(tx: Transaction): Promise<Transaction>;
  bulkPut(txs: Transaction[]): Promise<void>;
  remove(id: string): Promise<void>;
  count(userId?: string): Promise<number>;
  getLatestRateForCurrency(currencyCode: string, userId?: string): Promise<number | undefined>;
}

export const transactionRepository: ITransactionRepository = {
  async listAll(userId = LOCAL_USER_ID): Promise<Transaction[]> {
    const items = await db.transactions.where('userId').equals(userId).toArray();
    return items.sort(
      (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
    );
  },

  async listByDateRange(
    startISO: string,
    endISO: string,
    userId = LOCAL_USER_ID
  ): Promise<Transaction[]> {
    const items = await db.transactions
      .where('[userId+date]')
      .between([userId, startISO], [userId, endISO], true, true)
      .toArray();
    return items.sort(
      (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
    );
  },

  async getById(id: string): Promise<Transaction | undefined> {
    return db.transactions.get(id);
  },

  async save(tx: Transaction): Promise<Transaction> {
    const record: Transaction = {
      ...tx,
      updatedAt: new Date().toISOString(),
    };
    await db.transactions.put(record);
    return record;
  },

  async bulkPut(txs: Transaction[]): Promise<void> {
    if (txs.length === 0) return;
    await db.transactions.bulkPut(txs);
  },

  async remove(id: string): Promise<void> {
    await db.transactions.delete(id);
  },

  async count(userId = LOCAL_USER_ID): Promise<number> {
    return db.transactions.where('userId').equals(userId).count();
  },

  async getLatestRateForCurrency(
    currencyCode: string,
    userId = LOCAL_USER_ID
  ): Promise<number | undefined> {
    const all = await this.listAll(userId);
    const match = all.find(
      (t) => t.currency.toUpperCase() === currencyCode.toUpperCase() && t.exchangeRate > 0
    );
    return match?.exchangeRate;
  },
};
