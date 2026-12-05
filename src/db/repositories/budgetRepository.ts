import { db } from '../database';
import { LOCAL_USER_ID, type Budget } from '../../types/models';

export interface IBudgetRepository {
  listAll(userId?: string): Promise<Budget[]>;
  listByMonth(monthKey: string, userId?: string): Promise<Budget[]>;
  upsert(budget: Budget): Promise<Budget>;
  remove(id: string): Promise<void>;
  copyMonthBudgets(fromMonthKey: string, toMonthKey: string, userId?: string): Promise<number>;
}

export const budgetRepository: IBudgetRepository = {
  async listAll(userId = LOCAL_USER_ID): Promise<Budget[]> {
    return db.budgets.where('userId').equals(userId).toArray();
  },

  async listByMonth(monthKey: string, userId = LOCAL_USER_ID): Promise<Budget[]> {
    return db.budgets.where('[userId+monthKey]').equals([userId, monthKey]).toArray();
  },

  async upsert(budget: Budget): Promise<Budget> {
    const now = new Date().toISOString();
    const existing = await db.budgets
      .where('[userId+categoryId+monthKey]')
      .equals([budget.userId, budget.categoryId, budget.monthKey])
      .first();

    const record: Budget = {
      ...budget,
      id: existing?.id ?? budget.id,
      createdAt: existing?.createdAt ?? budget.createdAt ?? now,
      updatedAt: now,
    };
    await db.budgets.put(record);
    return record;
  },

  async remove(id: string): Promise<void> {
    await db.budgets.delete(id);
  },

  async copyMonthBudgets(
    fromMonthKey: string,
    toMonthKey: string,
    userId = LOCAL_USER_ID
  ): Promise<number> {
    const source = await this.listByMonth(fromMonthKey, userId);
    if (source.length === 0) return 0;

    const existingTarget = await this.listByMonth(toMonthKey, userId);
    const existingCatIds = new Set(existingTarget.map((b) => b.categoryId));
    const now = new Date().toISOString();

    const toCreate: Budget[] = source
      .filter((b) => !existingCatIds.has(b.categoryId))
      .map((b) => ({
        id: crypto.randomUUID(),
        userId,
        categoryId: b.categoryId,
        monthKey: toMonthKey,
        monthlyLimitBase: b.monthlyLimitBase,
        createdAt: now,
        updatedAt: now,
      }));

    if (toCreate.length > 0) {
      await db.budgets.bulkPut(toCreate);
    }
    return toCreate.length;
  },
};
