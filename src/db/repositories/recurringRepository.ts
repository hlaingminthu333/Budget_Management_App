import { db } from '../database';
import { LOCAL_USER_ID, type RecurringRule } from '../../types/models';

export interface IRecurringRepository {
  listAll(userId?: string): Promise<RecurringRule[]>;
  listActive(userId?: string): Promise<RecurringRule[]>;
  save(rule: RecurringRule): Promise<RecurringRule>;
  remove(id: string): Promise<void>;
}

export const recurringRepository: IRecurringRepository = {
  async listAll(userId = LOCAL_USER_ID): Promise<RecurringRule[]> {
    const items = await db.recurringRules.where('userId').equals(userId).toArray();
    return items.sort((a, b) => Number(b.active) - Number(a.active) || a.startDate.localeCompare(b.startDate));
  },

  async listActive(userId = LOCAL_USER_ID): Promise<RecurringRule[]> {
    const all = await this.listAll(userId);
    return all.filter((r) => r.active);
  },

  async save(rule: RecurringRule): Promise<RecurringRule> {
    const record: RecurringRule = {
      ...rule,
      updatedAt: new Date().toISOString(),
    };
    await db.recurringRules.put(record);
    return record;
  },

  async remove(id: string): Promise<void> {
    await db.recurringRules.delete(id);
  },
};
