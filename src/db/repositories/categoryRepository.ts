import { db } from '../database';
import { ensureDatabaseSeeded } from '../seed';
import { LOCAL_USER_ID, type Category, type TransactionType } from '../../types/models';

export interface ICategoryRepository {
  listAll(userId?: string): Promise<Category[]>;
  listActive(type?: TransactionType, userId?: string): Promise<Category[]>;
  getById(id: string): Promise<Category | undefined>;
  save(category: Category): Promise<Category>;
  setArchived(id: string, archived: boolean): Promise<void>;
}

export const categoryRepository: ICategoryRepository = {
  async listAll(userId = LOCAL_USER_ID): Promise<Category[]> {
    await ensureDatabaseSeeded();
    const items = await db.categories.where('userId').equals(userId).toArray();
    return items.sort((a, b) => a.sortOrder - b.sortOrder || a.nameEn.localeCompare(b.nameEn));
  },

  async listActive(type?: TransactionType, userId = LOCAL_USER_ID): Promise<Category[]> {
    const all = await this.listAll(userId);
    return all.filter((c) => !c.archived && (!type || c.type === type));
  },

  async getById(id: string): Promise<Category | undefined> {
    return db.categories.get(id);
  },

  async save(category: Category): Promise<Category> {
    const record: Category = {
      ...category,
      updatedAt: new Date().toISOString(),
    };
    await db.categories.put(record);
    return record;
  },

  async setArchived(id: string, archived: boolean): Promise<void> {
    await db.categories.update(id, {
      archived,
      updatedAt: new Date().toISOString(),
    });
  },
};
